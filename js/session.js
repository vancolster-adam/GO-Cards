// =========================================
// SESSION / SRS
// =========================================
function initSession() {
    let deckToUse = [...activeDeck];
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    if (reverseToggle.checked) {
        const reversedDeck = [];
        deckToUse.forEach(card => {
            const handler = getCardType(card);
            if (handler && handler.canReverse) {
                reversedDeck.push(...handler.reverse(card, selectedLangs));
            } else {
                reversedDeck.push(card);
            }
        });
        deckToUse = reversedDeck;
    }

    // Shuffle
    for (let i = deckToUse.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deckToUse[i], deckToUse[j]] = [deckToUse[j], deckToUse[i]];
    }

    sessionCards = deckToUse.map(card => {
        const handler = getCardType(card);
        const langStatus = handler ? handler.buildLangStatus(card, selectedLangs) : {};
        return { ...card, langStatus };
    });

    updateCounters();
    updateSession();
}

function updateCounters() {
    let enCours = 0; let connus = 0;
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    sessionCards.forEach(card => {
        const handler = getCardType(card);
        const unmastered = handler ? handler.getTargetLangs(card, selectedLangs) : [];
        if (unmastered.length === 0) connus++; else enCours++;
    });
    countEnCours.textContent = enCours;
    countConnus.textContent = connus;
}

function updateSession() {
    const now = Date.now();
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    sessionCards.forEach(c => {
        const handler = getCardType(c);
        const unmasteredLangs = handler ? handler.getTargetLangs(c, selectedLangs) : [];
        if (unmasteredLangs.length === 0) c.overallDueTime = Infinity;
        else c.overallDueTime = Math.min(...unmasteredLangs.map(lang => c.langStatus[lang].dueTime));
    });

    const cardsToReview = sessionCards.filter(c => c.overallDueTime !== Infinity);

    if (cardsToReview.length === 0) {
        currentCard = null;
        frontText.textContent = "🎉 Terminé pour cette sélection !";
        frontText.style.color = "#94a3b8";
        frontFlags.innerHTML = ''; answersContainer.innerHTML = '';
        btnTrue.style.display = 'none'; btnFalse.style.display = 'none';
        btnValidate.style.display = 'none'; btnRestart.style.display = 'flex';
        if (cardInner.classList.contains('is-flipped')) cardInner.classList.remove('is-flipped');
        return;
    }

    cardsToReview.sort((a, b) => a.overallDueTime - b.overallDueTime);
    const nextCard = cardsToReview[0];
    if (nextCard.overallDueTime > now) nextCard.overallDueTime = now;
    currentCard = nextCard;

    if (cardInner.classList.contains('is-flipped')) {
        isAnimating = true;
        cardInner.classList.remove('is-flipped');
        btnTrue.style.display = 'none'; btnFalse.style.display = 'none';
        btnValidate.style.display = 'none'; btnRestart.style.display = 'none';
        setTimeout(() => {
            renderCard(currentCard);
            resetActionButtons();
            isAnimating = false;
        }, 600);
    } else {
        renderCard(currentCard);
        resetActionButtons();
    }
}

function handleAnswer(action) {
    if (!currentCard || isAnimating) return;
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);
    const handler = getCardType(currentCard);
    if (!handler) return;

    const languesCibles = handler.getTargetLangs(currentCard, selectedLangs);
    const rows = answersContainer.querySelectorAll('.answer-row');

    languesCibles.forEach((lang, index) => {
        let isCorrect = false;
        if (action === 'all_true') isCorrect = true;
        else if (action === 'all_false') isCorrect = false;
        else if (action === 'mixed') {
            const checkbox = rows[index] ? rows[index].querySelector('input[type="checkbox"]') : null;
            isCorrect = checkbox ? checkbox.checked : false;
        }

        const status = currentCard.langStatus[lang];
        if (isCorrect) {
            if (status.stage === 0) status.stage = 3;
            else if (status.stage === 1) { status.stage = 2; status.dueTime = Date.now() + DELAY_20M; }
            else if (status.stage === 2) status.stage = 3;
        } else {
            status.stage = 1;
            status.dueTime = Date.now() + DELAY_10M;
        }
    });

    updateCounters();
    updateSession();
}
