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

    // ---- LISTENERS — IDENTIQUES pour les 3 familles ----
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
// bleu = au moins une carte du label est dans activeDeck
// → si aucun filtre de contenu n'est coché : rien d'allumé
// ==========================================
function updateRelatedPills() {
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    const anyContentFilter = selectedTypes.length > 0
        || selectedThemes.length > 0
        || selectedLangs.length > 0;

    // Rien de sélectionné → rien d'allumé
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
// Union additive : types ∪ langues ∪ thèmes
// + exclusion des cartes dont toutes les langues sont exclues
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
        // Carte dont toutes les langues sont exclues → retirée
        if (cardLangs.length > 0 && cardLangs.every(l => excludedLangs.has(l))) return false;

        // Aucun filtre de contenu actif → tout passe
        if (!hasType && !hasTheme && !hasLang) return true;

        const typeMatch = hasType && selectedTypes.includes(getTypeKeyOfCard(card));
        const themeMatch = hasTheme && card.theme && selectedThemes.includes(card.theme);
        const langMatch = hasLang && cardLangs.some(l => selectedLangs.includes(l));

        return typeMatch || themeMatch || langMatch;
    });
}

// ==========================================
// RECALCUL COMPLET après changement de filtre
// (réinitialise la session : comportement existant)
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
// Utilisée par initSession() ET syncSessionCards()
// pour préserver l'inversion lors des clics de badge.
//
// Types inversables :
//   - trad         : une carte inversée par langue non exclue
//   - voc-xx       : inversion simple (recto ↔ verso)
//   - cd-xx (PC)   : inversion "saisie de code" (front = explication,
//                    originalCode = code à retrouver)
// Sur mobile, cd-xx n'est PAS inversé.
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
                // trad inversé : une carte par langue non exclue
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
            // cd-xx inversé (PC uniquement) :
            // recto = explication, verso = champ de saisie
            // pour retrouver le code original (card.front)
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
// (utilisé après un clic sur un badge de langue)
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
// → exclut / ré-inclut la langue
// → ne réinitialise PAS la progression
// → préserve l'inversion si le toggle est actif
// ==========================================
function onBadgeClick(langue) {
    if (excludedLangs.has(langue)) excludedLangs.delete(langue);
    else excludedLangs.add(langue);

    recomputeActiveDeck();
    syncSessionCards();
    updateCounters();
    updateToggleVisibility();
    updateRelatedPills();

    // Recalcule les dueTime (getTargetLangs tient compte des exclusions)
    sessionCards.forEach(c => {
        const langs = getTargetLangs(c);
        c.overallDueTime = langs.length === 0
            ? Infinity
            : Math.min(...langs.map(l => c.langStatus[l].dueTime));
    });

    // Si la carte courante est encore valide → on la re-rend (badges mis à jour)
    if (currentCard) {
        const stillThere = sessionCards.find(c => c.id === currentCard.id);
        if (stillThere && stillThere.overallDueTime !== Infinity) {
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

    // Années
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

    // Ticks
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
    sessionCards.forEach(card => {
        if (isCardMastered(card)) connus++;
        else enCours++;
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

    const cardsToReview = sessionCards.filter(c => c.overallDueTime !== Infinity);

    if (cardsToReview.length === 0) {
        currentCard = null;
        codingRevealAnswer = false;        // ⬅ AJOUT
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

console.log("session.js > v15");
