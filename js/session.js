// ==========================================
// COMPTEURS DE FILTRES
// ==========================================
function updateFilterCounts() {
    // 1. Types (pills créées par buildFooter)
    Object.entries(CARD_TYPES).forEach(([type, label]) => {
        const count = allCards.filter(c => c.type.startsWith(type)).length;
        const input = document.querySelector(`.type-filter[value="${type}"]`);
        if (input && input.nextElementSibling) {
            input.nextElementSibling.textContent = `${label} (${count})`;
        }
    });

    // 2. Langues
    Object.entries(LANGUAGES).forEach(([lang, label]) => {
        const count = allCards.filter(c => c[lang] !== undefined || c.type.endsWith(`-${lang}`)).length;
        const input = document.querySelector(`.lang-filter[value="${lang}"]`);
        if (input && input.nextElementSibling) {
            input.nextElementSibling.textContent = `${label} (${count})`;
        }
    });

    // 3. Thèmes — pour TOUTES les cartes (peu importe le type)
    const themes = [...new Set(allCards.filter(c => c.theme).map(c => c.theme))].sort();
    const themeContainer = document.getElementById('themeFilters');
    if (themeContainer) {
        const row = themeContainer.closest('.filter-row');
        if (themes.length === 0) {
            if (row) row.style.display = 'none';
        } else {
            if (row) row.style.display = '';
            themeContainer.innerHTML = '';
            themes.forEach(theme => {
                const count = allCards.filter(c => c.theme === theme).length;
                const label = document.createElement('label');
                label.className = 'pill';
                label.innerHTML = `<input type="checkbox" class="theme-filter" value="${theme}" checked><span>${theme} (${count})</span>`;
                themeContainer.appendChild(label);
            });
            themeContainer.querySelectorAll('.theme-filter').forEach(cb => {
                cb.addEventListener('change', () => updateActiveDeck());
            });
        }
    }
}

// ==========================================
// DECK ACTIF (selon filtres)
// ==========================================
function updateActiveDeck() {
    const minVal = parseInt(dateMinInput.value);
    const maxVal = parseInt(dateMaxInput.value);
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);

    activeDeck = allCards.filter(card => {
        const cardTime = parseDate(card.date).getTime();
        const typeMatch = selectedTypes.some(t => card.type.startsWith(t));
        // Toutes les cartes avec thème sont filtrées ; celles sans thème passent toujours
        const themeMatch = !card.theme || selectedThemes.includes(card.theme);
        return cardTime >= minVal && cardTime <= maxVal && typeMatch && themeMatch;
    });
    buildVocabulary();
    initSession();
}

function updateToggleVisibility() {
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    if (selectedTypes.some(t => isReversibleType(t))) toggleContainer.style.display = 'flex';
    else toggleContainer.style.display = 'none';
}

// ==========================================
// FRISE CHRONOLOGIQUE
// ==========================================
function initTimeline() {
    let minTime = Infinity, maxTime = -Infinity;
    allCards.forEach(card => {
        const time = parseDate(card.date).getTime();
        if (time < minTime) minTime = time;
        if (time > maxTime) maxTime = time;
    });
    if (maxTime === minTime) maxTime += 1000 * 60 * 60 * 24;

    dateMinInput.min = minTime; dateMinInput.max = maxTime; dateMinInput.value = minTime;
    dateMaxInput.min = minTime; dateMaxInput.max = maxTime; dateMaxInput.value = maxTime;

    const yearsContainer = document.getElementById('timelineYears');
    yearsContainer.innerHTML = '';
    const startYear = new Date(minTime).getFullYear();
    const endYear = new Date(maxTime).getFullYear();
    let lastPercent = -100;
    for (let y = startYear; y <= endYear; y++) {
        const yearStart = new Date(y, 0, 1).getTime();
        const actualTime = Math.max(minTime, Math.min(maxTime, yearStart));
        const percent = ((actualTime - minTime) / (maxTime - minTime)) * 100;
        if (percent - lastPercent > 8) {
            const span = document.createElement('span');
            span.textContent = y;
            span.style.left = `${percent}%`;
            if (percent < 5) span.style.transform = 'translateX(0%)';
            else if (percent > 95) span.style.transform = 'translateX(-100%)';
            yearsContainer.appendChild(span);
            lastPercent = percent;
        }
    }

    const ticksContainer = document.getElementById('timelineTicks');
    ticksContainer.innerHTML = '';
    allCards.forEach(card => {
        const time = parseDate(card.date).getTime();
        const percent = ((time - minTime) / (maxTime - minTime)) * 100;
        const tick = document.createElement('div');
        tick.className = 'timeline-tick';
        tick.style.left = `${percent}%`;
        ticksContainer.appendChild(tick);
    });

    updateDateDisplay();
    dateMinInput.addEventListener('input', updateDateDisplay);
    dateMaxInput.addEventListener('input', updateDateDisplay);
}

function updateDateDisplay() {
    let valMin = parseInt(dateMinInput.value);
    let valMax = parseInt(dateMaxInput.value);
    if (valMin > valMax) { dateMinInput.value = valMax; valMin = valMax; }
    dateDisplayStart.textContent = formatDate(valMin);
    dateDisplayEnd.textContent = formatDate(valMax);
    updateActiveDeck();
}

// ==========================================
// SESSION
// ==========================================
function initSession() {
    let deckToUse = [...activeDeck];
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    // Inversion (trad et voc uniquement)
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
                        deckId: card.deckId, deckName: card.deckName,
                        theme: card.theme                    // ⬅ préserve le thème
                    };
                    revCard.answer = card.front;
                    reversedDeck.push(revCard);
                } else {
                    const langues = Object.keys(card).filter(key =>
                        !['id', 'type', 'date', 'front', 'deckId', 'deckName', 'theme'].includes(key)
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
                                deckId: card.deckId, deckName: card.deckName,
                                theme: card.theme            // ⬅ préserve le thème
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

console.log("session.js > v1");
