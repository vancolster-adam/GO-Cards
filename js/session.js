// ==========================================
// INITIALISATION DE LA SESSION
// ==========================================
function initSession() {
    let deckToUse = [...activeDeck];
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    // Inversion des cartes (trad et voc uniquement)
    if (reverseToggle.checked) {
        const reversedDeck = [];
        deckToUse.forEach(card => {
            if (isReversibleType(card.type)) {
                if (card.type.startsWith('voc')) {
                    const parsedTrad = parseTranslation(card.answer);
                    const langKey = getLangKeyFromType(card.type);
                    const revCard = {
                        id: card.id + "-rev", type: card.type, date: card.date,
                        front: parsedTrad.text, isReversed: true, reversedLang: langKey,
                        originalText: card.front, originalTrad: parsedTrad,
                        deckId: card.deckId, deckName: card.deckName
                    };
                    revCard.answer = card.front;
                    reversedDeck.push(revCard);
                } else {
                    const langues = Object.keys(card).filter(key =>
                        !['id', 'type', 'date', 'front', 'deckId', 'deckName'].includes(key)
                        && selectedLangs.includes(key)
                    );
                    if (langues.length === 0) reversedDeck.push(card);
                    else {
                        langues.forEach(lang => {
                            const parsedTrad = parseTranslation(card[lang]);
                            const revCard = {
                                id: card.id + "-rev-" + lang, type: card.type, date: card.date,
                                front: parsedTrad.text, isReversed: true, reversedLang: lang,
                                originalText: card.front, originalTrad: parsedTrad,
                                deckId: card.deckId, deckName: card.deckName
                            };
                            revCard[lang] = card.front;
                            reversedDeck.push(revCard);
                        });
                    }
                }
            } else {
                reversedDeck.push(card);
            }
        });
        deckToUse = reversedDeck;
    }

    // Mélange
    for (let i = deckToUse.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deckToUse[i], deckToUse[j]] = [deckToUse[j], deckToUse[i]];
    }

    sessionCards = deckToUse.map(card => ({
        ...card,
        langStatus: initLangStatus(card)
    }));

    updateCounters();
    updateSession();
}

// ==========================================
// COMPTEURS
// ==========================================
function updateCounters() {
    let enCours = 0, connus = 0;
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    sessionCards.forEach(card => {
        if (isCardMastered(card, selectedLangs)) connus++;
        else enCours++;
    });
    countEnCours.textContent = enCours;
    countConnus.textContent = connus;
}

// ==========================================
// CARTE SUIVANTE
// ==========================================
function updateSession() {
    const now = Date.now();
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    sessionCards.forEach(c => {
        const langs = getTargetLangs(c, selectedLangs);
        if (langs.length === 0) c.overallDueTime = Infinity;
        else c.overallDueTime = Math.min(...langs.map(lang => c.langStatus[lang].dueTime));
    });

    const cardsToReview = sessionCards.filter(c => c.overallDueTime !== Infinity);

    if (cardsToReview.length === 0) {
        currentCard = null;
        frontText.textContent = "🎉 Terminé pour cette sélection !";
        frontText.style.color = "#94a3b8";
        frontFlags.innerHTML = '';
        answersContainer.innerHTML = '';
        btnTrue.style.display = 'none';
        btnFalse.style.display = 'none';
        btnValidate.style.display = 'none';
        btnRestart.style.display = 'flex';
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
        btnTrue.style.display = 'none';
        btnFalse.style.display = 'none';
        btnValidate.style.display = 'none';
        btnRestart.style.display = 'none';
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

// ==========================================
// TRAITEMENT D'UNE RÉPONSE
// ==========================================
function handleAnswer(action) {
    if (!currentCard || isAnimating) return;
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);
    const languesCibles = getTargetLangs(currentCard, selectedLangs);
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

// ==========================================
// BOUTONS D'ACTION
// ==========================================
function resetActionButtons() {
    btnTrue.style.display = 'flex';
    btnFalse.style.display = 'flex';
    btnValidate.style.display = 'none';
    btnRestart.style.display = 'none';
}

function updateActionButtons() {
    if (!currentCard || currentCard.type !== 'trad' || currentCard.isReversed) return;
    const checkboxes = answersContainer.querySelectorAll('input[type="checkbox"]');
    if (checkboxes.length <= 1) return;

    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    if (checkedCount > 0) {
        btnTrue.style.display = 'none';
        btnFalse.style.display = 'none';
        btnValidate.style.display = 'flex';
    } else {
        resetActionButtons();
    }
}

// ==========================================
// FLIP
// ==========================================
function flipCard() {
    if (isAnimating) return;
    document.querySelectorAll('.detect-word.active').forEach(el => el.classList.remove('active'));
    hideTooltip();
    cardInner.classList.toggle('is-flipped');
}
