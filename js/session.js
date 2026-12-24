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
        const label = (CARD_TYPES[type] && CARD_TYPES[type].label) || type;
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

        if (card.theme && excludedThemes.has(card.theme)) return false;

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
    renderRejectedBadges();
}

// ==========================================
// CONSTRUCTION DU DECK AVEC INVERSION
// ==========================================

// Copie les métadonnées communes d'une carte (utilisé par les cartes inversées)
function cardMeta(card) {
    return {
        type: card.type,
        date: card.date,
        deckId: card.deckId,
        deckName: card.deckName,
        theme: card.theme,
        level: card.level,
    };
}

function buildDeckWithReversal(deck) {
    if (!reverseToggle.checked) return [...deck];

    const reversedDeck = [];
    deck.forEach(card => {
        const kind = getReversalKind(card.type);

        if (kind === 'swap' && isSingleAnswerType(card.type)) {
            const parsedTrad = parseTranslation(card.answer);
            const langKey = getLangKeyFromType(card.type);
            const revCard = {
                id: card.id + "-rev",
                ...cardMeta(card),
                front: parsedTrad.text, isReversed: true, reversedLang: langKey,
                originalText: card.front, originalTrad: parsedTrad,
            };
            revCard.answer = card.front;
            reversedDeck.push(revCard);
        } else if (kind === 'swap') {
            const cardLangs = getCardLangKeys(card);
            const langues = cardLangs.filter(l => !excludedLangs.has(l));
            if (langues.length === 0) reversedDeck.push(card);
            else {
                langues.forEach(lang => {
                    const parsedTrad = parseTranslation(card[lang]);
                    const revCard = {
                        id: card.id + "-rev-" + lang,
                        ...cardMeta(card),
                        front: parsedTrad.text, isReversed: true, reversedLang: lang,
                        originalText: card.front, originalTrad: parsedTrad,
                    };
                    revCard[lang] = card.front;
                    reversedDeck.push(revCard);
                });
            }
        } else if (kind === 'exercise' && isDesktopView()) {
            const parsedAns = parseTranslation(card.answer);
            const revCard = {
                id: card.id + "-rev",
                ...cardMeta(card),
                front: parsedAns.text,
                isReversed: true,
                isCodingReversed: true,
                originalCode: card.front,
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
    updatePostSessionFilterButtons();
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
    renderRejectedBadges();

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
            formsCheckResult = null;
            setButtons('question');
            renderCard(currentCard);
            return;
        }
    }
    updateSession();
}

function onThemeBadgeClick(theme) {
    if (excludedThemes.has(theme)) excludedThemes.delete(theme);
    else excludedThemes.add(theme);

    recomputeActiveDeck();
    syncSessionCards();
    updateCounters();
    updateToggleVisibility();
    updateRelatedPills();
    renderRejectedBadges();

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
            formsCheckResult = null;
            setButtons('question');
            renderCard(currentCard);
            return;
        }
    }
    updateSession();
}

// ==========================================
// VISIBILITÉ DU TOGGLE "INVERSER"
// ==========================================
function updateToggleVisibility() {
    const hasSwap = activeDeck.some(c => getReversalKind(c.type) === 'swap');
    const hasExercise = isDesktopView() && activeDeck.some(c => getReversalKind(c.type) === 'exercise');
    toggleContainer.style.display = (hasSwap || hasExercise) ? 'flex' : 'none';
}

// ==========================================
// FILTRE DE NIVEAUX (PC uniquement)
// ==========================================
function matchesLevelFilter(card) {
    if (selectedLevel === null) return true;
    if (selectedLevel === 'none') return !card.level;
    return String(card.level) === String(selectedLevel);
}

function computeAllLevels() {
    allLevels = [...new Set(
        allCards
            .filter(c => c.level !== undefined && c.level !== null)
            .map(c => String(c.level))
    )].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    // Répartition par système
    levelsBySystem = {};
    Object.keys(LEVEL_SYSTEMS).forEach(sysKey => {
        const sys = LEVEL_SYSTEMS[sysKey];
        let found;
        if (sys.levels === null) {
            // Système dynamique : tout level numérique détecté dans la data
            found = allLevels.filter(l => isNumericLevel(l));
        } else {
            // Système à liste fixe : intersection avec allLevels
            found = sys.levels.filter(l => allLevels.includes(l));
        }
        if (found.length > 0) levelsBySystem[sysKey] = found;
    });
}

function buildPostSessionFilter() {
    const cardContainer = document.querySelector('.card-container');
    if (!cardContainer || document.getElementById('postSessionFilter')) return;

    const stage = document.createElement('div');
    stage.className = 'card-stage';
    cardContainer.parentNode.insertBefore(stage, cardContainer);

    const panel = document.createElement('div');
    panel.id = 'postSessionFilter';
    panel.className = 'post-session-filter';

    // === Section 1 : Levels (une colonne par système détecté) ===
    const levelsSection = document.createElement('div');
    levelsSection.className = 'post-session-section';
    levelsSection.dataset.section = 'levels';

    const levelsHeader = document.createElement('div');
    levelsHeader.className = 'post-session-section-header';
    const levelsTitle = document.createElement('span');
    levelsTitle.className = 'post-session-filter-title';
    levelsTitle.textContent = 'Levels';
    levelsHeader.appendChild(levelsTitle);

    const levelsContent = document.createElement('div');
    levelsContent.className = 'post-session-section-content levels-columns';

    const makeBtn = (label, dataLevel, system) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-btn';
        btn.dataset.level = dataLevel;
        btn.dataset.system = system;
        btn.textContent = label;
        btn.onclick = (e) => {
            e.stopPropagation();
            setLevelFilter(dataLevel === 'all' ? null : dataLevel);
        };
        return btn;
    };

    // Une colonne par système présent dans les données
    Object.keys(levelsBySystem).forEach(sysKey => {
        const sys = LEVEL_SYSTEMS[sysKey];
        const column = document.createElement('div');
        column.className = 'level-column';
        column.dataset.system = sysKey;

        const colTitle = document.createElement('span');
        colTitle.className = 'level-column-title';
        colTitle.textContent = sys.label;
        column.appendChild(colTitle);

        column.appendChild(makeBtn('All', 'all', sysKey));
        levelsBySystem[sysKey].forEach(lv => {
            column.appendChild(makeBtn(String(lv), String(lv), sysKey));
        });
        column.appendChild(makeBtn('Unassigned', 'none', sysKey));

        levelsContent.appendChild(column);
    });

    levelsSection.appendChild(levelsHeader);
    levelsSection.appendChild(levelsContent);
    panel.appendChild(levelsSection);

    // === Section 2 : Excluded ===
    const excludedSection = document.createElement('div');
    excludedSection.className = 'post-session-section';
    excludedSection.dataset.section = 'excluded';

    const excludedHeader = document.createElement('div');
    excludedHeader.className = 'post-session-section-header';
    const excludedTitle = document.createElement('span');
    excludedTitle.className = 'post-session-filter-title';
    excludedTitle.textContent = 'Excluded';
    excludedHeader.appendChild(excludedTitle);

    const excludedContent = document.createElement('div');
    excludedContent.className = 'post-session-section-content';

    const rejectedLangs = document.createElement('div');
    rejectedLangs.className = 'badge-filter-container';
    rejectedLangs.id = 'rejectedLangsFilter';

    const rejectedThemes = document.createElement('div');
    rejectedThemes.className = 'badge-filter-container';
    rejectedThemes.id = 'rejectedThemesFilter';

    excludedContent.appendChild(rejectedLangs);
    excludedContent.appendChild(rejectedThemes);

    excludedSection.appendChild(excludedHeader);
    excludedSection.appendChild(excludedContent);
    panel.appendChild(excludedSection);

    stage.appendChild(panel);
    stage.appendChild(cardContainer);
    updatePostSessionFilterButtons();
    updatePostSessionSections();
}

function updatePostSessionFilterButtons() {
    // Compte les cartes par niveau dans la session courante
    const sessionCountByLevel = {};
    sessionCards.forEach(c => {
        const key = c.level !== undefined && c.level !== null ? String(c.level) : 'none';
        sessionCountByLevel[key] = (sessionCountByLevel[key] || 0) + 1;
    });

    document.querySelectorAll('#postSessionFilter .level-btn').forEach(btn => {
        const dataLevel = btn.dataset.level;

        // Unspecified : visible s'il y a ≥1 carte sans level dans la session
        if (dataLevel === 'none') {
            const hasNone = (sessionCountByLevel['none'] || 0) > 0;
            btn.style.display = hasNone ? '' : 'none';
        }

        // Levels : unavailable (grisé) si aucune carte de ce level dans la session
        let unavailable = false;
        if (dataLevel !== 'all' && dataLevel !== 'none') {
            unavailable = (sessionCountByLevel[dataLevel] || 0) === 0;
        }
        btn.classList.toggle('unavailable', unavailable);

        // Active (seulement si pas unavailable)
        const val = dataLevel === 'all' ? null : dataLevel;
        btn.classList.toggle('active', val === selectedLevel && !unavailable);
    });
}

function updatePostSessionSections() {
    const levelsSection = document.querySelector('.post-session-section[data-section="levels"]');
    const excludedSection = document.querySelector('.post-session-section[data-section="excluded"]');
    if (!levelsSection || !excludedSection) return;

    // Levels : déplier si au moins une carte de la session active a un level
    const hasLevels = activeDeck.some(c => c.level);
    levelsSection.classList.toggle('collapsed', !hasLevels);

    // Excluded : déplier si au moins une langue ou un thème est exclu
    const hasExcluded = excludedLangs.size > 0 || excludedThemes.size > 0;
    excludedSection.classList.toggle('collapsed', !hasExcluded);
}

function setLevelFilter(level) {
    if (level === null) {
        selectedLevel = null;
    } else {
        selectedLevel = (selectedLevel === level) ? null : level;
    }
    updatePostSessionFilterButtons();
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
    updatePostSessionFilterButtons();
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
        formsCheckResult = null;
        frontText.classList.remove('code-front');
        frontText.textContent = "🎉 Terminé pour cette sélection !";
        frontText.style.color = 'var(--text-subtle)';
        frontFlags.innerHTML = '';
        answersContainer.innerHTML = '';
        setButtons('done');
        if (cardInner.classList.contains('is-flipped')) cardInner.classList.remove('is-flipped');
        return;
    }

    cardsToReview.sort((a, b) => a.overallDueTime - b.overallDueTime);
    const nextCard = cardsToReview[0];
    if (nextCard.overallDueTime > now) nextCard.overallDueTime = now;
    currentCard = nextCard;
    formsCheckResult = null;

    if (cardInner.classList.contains('is-flipped')) {
        isAnimating = true;
        cardInner.classList.remove('is-flipped');
        setButtons('hidden');
        setTimeout(() => {
            setButtons('question');
            renderCard(currentCard);
            isAnimating = false;
        }, 600);
    } else {
        setButtons('question');
        renderCard(currentCard);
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

console.log("session.js > v1");
