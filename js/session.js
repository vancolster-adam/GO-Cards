// ==========================================
// PILLS DE FILTRES — générées depuis les cartes
// ==========================================

function getPresentTypes() {
    const set = new Set(allCards.map(card => getTypeKeyOfCard(card)));
    const known = Object.keys(CARD_TYPES).filter(k => set.has(k));
    const unknown = [...set].filter(k => !CARD_TYPES[k]).sort();
    return [...known, ...unknown];
}

function getPresentLangs() {
    const set = new Set();
    allCards.forEach(card => getCardLangKeys(card).forEach(l => set.add(l)));
    const known = Object.keys(LANGUAGES).filter(k => set.has(k));
    const unknown = [...set].filter(k => !LANGUAGES[k]).sort();
    return [...known, ...unknown];
}

function getPresentThemes() {
    return [...new Set(allCards.filter(c => c.theme).map(c => c.theme))].sort();
}

function makePill(className, value, text, checked) {
    const label = document.createElement('label');
    label.className = 'pill';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = className;
    input.value = value;
    if (checked) input.checked = true;
    const span = document.createElement('span');
    span.textContent = text;
    label.appendChild(input);
    label.appendChild(span);
    return label;
}

function renderFilterPills() {
    const typeContainer = document.getElementById('typeFilters');
    const langContainer = document.getElementById('langFilters');
    const themeContainer = document.getElementById('themeFilters');

    // ---- TYPES ----
    typeContainer.innerHTML = '';
    const presentTypes = getPresentTypes();
    presentTypes.forEach((type, index) => {
        const count = allCards.filter(c => getTypeKeyOfCard(c) === type).length;
        const label = CARD_TYPES[type] || type;
        typeContainer.appendChild(
            makePill('type-filter', type, `${label} (${count})`, index === 0)
        );
    });

    // ---- LANGUES ----
    langContainer.innerHTML = '';
    getPresentLangs().forEach(lang => {
        const count = allCards.filter(c => getCardLangKeys(c).includes(lang)).length;
        const label = LANGUAGES[lang] || lang;
        langContainer.appendChild(
            makePill('lang-filter', lang, `${label} (${count})`, false)
        );
    });

    // ---- THÈMES ----
    const themes = getPresentThemes();
    themeContainer.innerHTML = '';
    const themeRow = themeContainer.closest('.filter-row');
    if (themes.length === 0) {
        if (themeRow) themeRow.style.display = 'none';
    } else {
        if (themeRow) themeRow.style.display = '';
        themes.forEach(theme => {
            const count = allCards.filter(c => c.theme === theme).length;
            themeContainer.appendChild(
                makePill('theme-filter', theme, `${theme} (${count})`, false)
            );
        });
    }

    // ---- LISTENERS ----
    typeContainer.querySelectorAll('.type-filter').forEach(cb => {
        cb.addEventListener('change', () => updateActiveDeck());
    });
    langContainer.querySelectorAll('.lang-filter').forEach(cb => {
        cb.addEventListener('change', () => updateActiveDeck());
    });
    themeContainer.querySelectorAll('.theme-filter').forEach(cb => {
        cb.addEventListener('change', () => updateActiveDeck());
    });
}

// ==========================================
// MET EN ÉVIDENCE LES LABELS NON COCHÉS
// ==========================================
function updateRelatedPills() {
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    const anyContentFilter = selectedTypes.length > 0
        || selectedThemes.length > 0
        || selectedLangs.length > 0;

    if (!anyContentFilter) {
        document.querySelectorAll('.pill span').forEach(span => span.classList.remove('related'));
        return;
    }

    const activeIds = new Set(activeDeck.map(c => c.id));

    const processPill = (input, cardsOfLabel) => {
        const span = input.nextElementSibling;
        if (!span) return;
        span.classList.remove('related');
        if (input.checked) return;
        if (cardsOfLabel.some(c => activeIds.has(c.id))) {
            span.classList.add('related');
        }
    };

    document.querySelectorAll('.type-filter').forEach(input => {
        const cards = allCards.filter(c => getTypeKeyOfCard(c) === input.value);
        processPill(input, cards);
    });
    document.querySelectorAll('.lang-filter').forEach(input => {
        const cards = allCards.filter(c => getCardLangKeys(c).includes(input.value));
        processPill(input, cards);
    });
    document.querySelectorAll('.theme-filter').forEach(input => {
        const cards = allCards.filter(c => c.theme === input.value);
        processPill(input, cards);
    });
}

// ==========================================
// CALCUL PUR DU DECK ACTIF (sans toucher à la session)
// ==========================================
function recomputeActiveDeck() {
    const minVal = parseInt(dateMinInput.value);
    const maxVal = parseInt(dateMaxInput.value);
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    const hasType = selectedTypes.length > 0;
    const hasTheme = selectedThemes.length > 0;
    const hasLang = selectedLangs.length > 0;

    activeDeck = allCards.filter(card => {
        const cardTime = parseDate(card.date).getTime();
        if (cardTime < minVal || cardTime > maxVal) return false;

        const cardLangs = getCardLangKeys(card);
        if (cardLangs.length > 0 && cardLangs.every(l => excludedLangs.has(l))) return false;

        if (!hasType && !hasTheme && !hasLang) return true;

        const typeMatch = hasType && selectedTypes.includes(getTypeKeyOfCard(card));
        const themeMatch = hasTheme && card.theme && selectedThemes.includes(card.theme);
        const langMatch = hasLang && cardLangs.some(l => selectedLangs.includes(l));

        return typeMatch || themeMatch || langMatch;
    });
}

// ==========================================
// RECALCUL COMPLET après changement de filtre
// ==========================================
function updateActiveDeck() {
    recomputeActiveDeck();
    buildVocabulary();
    initSession();
    updateToggleVisibility();
    updateRelatedPills();
}

// ==========================================
// CONSTRUCTION DU DECK AVEC INVERSION
// ==========================================
function buildDeckWithReversal(deck) {
    if (!reverseToggle.checked) return [...deck];

    const reversedDeck = [];
    deck.forEach(card => {
        if (isReversibleType(card.type)) {
            if (card.type.startsWith('voc')) {
                const parsedTrad = parseTranslation(card.answer);
                const langKey = getLangKeyFromType(card.type);
                const revCard = {
                    id: card.id + "-rev", type: card.type, date: card.date,
                    front: parsedTrad.text, isReversed: true, reversedLang: langKey,
                    originalText: card.front, originalTrad: parsedTrad,
                    deckId: card.deckId, deckName: card.deckName,
                    theme: card.theme
                };
                revCard.answer = card.front;
                reversedDeck.push(revCard);
            } else {
                const cardLangs = getCardLangKeys(card);
                const langues = cardLangs.filter(l => !excludedLangs.has(l));
                if (langues.length === 0) reversedDeck.push(card);
                else {
                    langues.forEach(lang => {
                        const parsedTrad = parseTranslation(card[lang]);
                        const revCard = {
                            id: card.id + "-rev-" + lang, type: card.type, date: card.date,
                            front: parsedTrad.text, isReversed: true, reversedLang: lang,
                            originalText: card.front, originalTrad: parsedTrad,
                            deckId: card.deckId, deckName: card.deckName,
                            theme: card.theme
                        };
                        revCard[lang] = card.front;
                        reversedDeck.push(revCard);
                    });
                }
            }
        } else if (isCodingType(card.type) && isDesktopView()) {
            const parsedAns = parseTranslation(card.answer);
            const revCard = {
                id: card.id + "-rev",
                type: card.type,
                date: card.date,
                front: parsedAns.text,
                isReversed: true,
                isCodingReversed: true,
                originalCode: card.front,
                deckId: card.deckId,
                deckName: card.deckName,
                theme: card.theme
            };
            reversedDeck.push(revCard);
        } else {
            reversedDeck.push(card);
        }
    });
    return reversedDeck;
}

// ==========================================
// SYNCHRONISE sessionCards SANS réinitialiser langStatus
// ==========================================
function syncSessionCards() {
    const deckToUse = buildDeckWithReversal(activeDeck);
    const existingById = new Map(sessionCards.map(c => [c.id, c]));
    sessionCards = deckToUse.map(card => {
        const existing = existingById.get(card.id);
        if (existing) return { ...card, langStatus: existing.langStatus };
        return { ...card, langStatus: initLangStatus(card) };
    });
}

// ==========================================
// CLIC SUR UN BADGE DE LANGUE
// ==========================================
function onBadgeClick(langue) {
    if (excludedLangs.has(langue)) excludedLangs.delete(langue);
    else excludedLangs.add(langue);

    recomputeActiveDeck();
    syncSessionCards();
    updateCounters();
    updateToggleVisibility();
    updateRelatedPills();

    sessionCards.forEach(c => {
        const langs = getTargetLangs(c);
        c.overallDueTime = langs.length === 0
            ? Infinity
            : Math.min(...langs.map(l => c.langStatus[l].dueTime));
    });

    if (currentCard) {
        const stillThere = sessionCards.find(c => c.id === currentCard.id);
        if (stillThere && matchesLevelFilter(stillThere) && stillThere.overallDueTime !== Infinity) {
            currentCard = stillThere;
            renderCard(currentCard);
            resetActionButtons();
            return;
        }
    }
    updateSession();
}

// ==========================================
// VISIBILITÉ DU TOGGLE "INVERSER"
// ==========================================
function updateToggleVisibility() {
    const hasNormalReversible = activeDeck.some(c => isReversibleType(c.type));
    const hasCoding = isDesktopView() && activeDeck.some(c => isCodingType(c.type));
    toggleContainer.style.display = (hasNormalReversible || hasCoding) ? 'flex' : 'none';
}

// ==========================================
// FILTRE DE NIVEAUX (PC uniquement)
// ==========================================
function matchesLevelFilter(card) {
    if (selectedLevel === null) return true;
    if (!card.level) return true;
    return card.level === selectedLevel;
}

function buildLevelFilter() {
    const cardContainer = document.querySelector('.card-container');
    if (!cardContainer || document.getElementById('levelFilter')) return;

    const stage = document.createElement('div');
    stage.className = 'card-stage';
    cardContainer.parentNode.insertBefore(stage, cardContainer);

    const panel = document.createElement('div');
    panel.id = 'levelFilter';
    panel.className = 'level-filter';

    const title = document.createElement('span');
    title.className = 'level-filter-title';
    title.textContent = 'Levels';
    panel.appendChild(title);

    const makeBtn = (label, level) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-btn';
        btn.dataset.level = level === null ? 'all' : String(level);
        btn.textContent = label;
        btn.onclick = (e) => {
            e.stopPropagation();
            setLevelFilter(level);
        };
        return btn;
    };

    panel.appendChild(makeBtn('All', null));
    [1, 2, 3, 4].forEach(lv => panel.appendChild(makeBtn('Level ' + lv, lv)));

    stage.appendChild(panel);
    stage.appendChild(cardContainer);
    updateLevelFilterButtons();
}

function updateLevelFilterButtons() {
    document.querySelectorAll('#levelFilter .level-btn').forEach(btn => {
        const val = btn.dataset.level === 'all' ? null : Number(btn.dataset.level);
        btn.classList.toggle('active', val === selectedLevel);
    });
}

function setLevelFilter(level) {
    if (level === null) {
        selectedLevel = null;
    } else {
        selectedLevel = (selectedLevel === level) ? null : level;
    }
    updateLevelFilterButtons();
    updateCounters();

    if (!currentCard || !matchesLevelFilter(currentCard)) {
        updateSession();
    }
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
    let deckToUse = buildDeckWithReversal(activeDeck);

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
    sessionCards.forEach(card => {
        if (isCardMastered(card)) {
            connus++;
        } else if (matchesLevelFilter(card)) {
            enCours++;
        }
    });
    countEnCours.textContent = enCours;
    countConnus.textContent = connus;
}

function updateSession() {
    const now = Date.now();

    sessionCards.forEach(c => {
        const langs = getTargetLangs(c);
        if (langs.length === 0) c.overallDueTime = Infinity;
        else c.overallDueTime = Math.min(...langs.map(lang => c.langStatus[lang].dueTime));
    });

    const cardsToReview = sessionCards.filter(c =>
        matchesLevelFilter(c) && c.overallDueTime !== Infinity
    );

    if (cardsToReview.length === 0) {
        currentCard = null;
        codingRevealAnswer = false;
        frontText.classList.remove('code-front');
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
    codingRevealAnswer = false;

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
    const languesCibles = getTargetLangs(currentCard);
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

console.log("session.js > v16");
