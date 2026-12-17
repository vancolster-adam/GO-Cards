// ==========================================
// PILLS DE FILTRES — générées depuis les cartes
// ==========================================

// Types présents dans les cartes (triés : connus d'abord, inconnus ensuite)
function getPresentTypes() {
    const set = new Set(allCards.map(card => getTypeKeyOfCard(card)));
    const known = Object.keys(CARD_TYPES).filter(k => set.has(k));
    const unknown = [...set].filter(k => !CARD_TYPES[k]).sort();
    return [...known, ...unknown];
}

// Langues présentes dans les cartes
function getPresentLangs() {
    const set = new Set();
    allCards.forEach(card => getCardLangKeys(card).forEach(l => set.add(l)));
    const known = Object.keys(LANGUAGES).filter(k => set.has(k));
    const unknown = [...set].filter(k => !LANGUAGES[k]).sort();
    return [...known, ...unknown];
}

// Thèmes présents dans les cartes
function getPresentThemes() {
    return [...new Set(allCards.filter(c => c.theme).map(c => c.theme))].sort();
}

// Fabrique une pill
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

// Construit / reconstruit les pills des 3 familles
// et attache TOUS les listeners au même endroit.
function renderFilterPills() {
    const typeContainer = document.getElementById('typeFilters');
    const langContainer = document.getElementById('langFilters');
    const themeContainer = document.getElementById('themeFilters');

    // ---- TYPES ----
    typeContainer.innerHTML = '';
    getPresentTypes().forEach(type => {
        const count = allCards.filter(c => getTypeKeyOfCard(c) === type).length;
        const label = CARD_TYPES[type] || type;
        typeContainer.appendChild(
            makePill('type-filter', type, `${label} (${count})`, type === 'trad')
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

    // ---- LISTENERS (attachés une seule fois, ici) ----
    typeContainer.querySelectorAll('.type-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateActiveDeck();
            updateToggleVisibility();
        });
    });
    langContainer.querySelectorAll('.lang-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateCounters();
            updateSession();
        });
    });
    themeContainer.querySelectorAll('.theme-filter').forEach(cb => {
        cb.addEventListener('change', () => updateActiveDeck());
    });
}

// ==========================================
// MET EN ÉVIDENCE LES LABELS "RELIÉS"
// Un label non coché s'allume discrètement s'il partage
// au moins une carte avec le deck actif.
// Ne s'applique que si un filtre de contenu (type ou thème)
// est actif, sinon on allumerait tout.
// ==========================================
function updateRelatedPills() {
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);
    const contentFilterActive = selectedTypes.length > 0 || selectedThemes.length > 0;

    // Types
    document.querySelectorAll('.type-filter').forEach(input => {
        const span = input.nextElementSibling;
        if (!span) return;
        if (!contentFilterActive || input.checked) {
            span.classList.remove('related');
            return;
        }
        const has = activeDeck.some(c => getTypeKeyOfCard(c) === input.value);
        span.classList.toggle('related', has);
    });

    // Thèmes
    document.querySelectorAll('.theme-filter').forEach(input => {
        const span = input.nextElementSibling;
        if (!span) return;
        if (!contentFilterActive || input.checked) {
            span.classList.remove('related');
            return;
        }
        const has = activeDeck.some(c => c.theme === input.value);
        span.classList.toggle('related', has);
    });

    // Langues (cohérent avec le reste : si une carte du deck actif
    // contient cette langue, la pill s'allume discrètement)
    document.querySelectorAll('.lang-filter').forEach(input => {
        const span = input.nextElementSibling;
        if (!span) return;
        if (!contentFilterActive || input.checked) {
            span.classList.remove('related');
            return;
        }
        const has = activeDeck.some(c => getCardLangKeys(c).includes(input.value));
        span.classList.toggle('related', has);
    });
}

// ==========================================
// DECK ACTIF (selon filtres)
// Règle : sélection vide = pas de filtre sur cette famille
// ==========================================
function updateActiveDeck() {
    const minVal = parseInt(dateMinInput.value);
    const maxVal = parseInt(dateMaxInput.value);
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    const selectedThemes = Array.from(document.querySelectorAll('.theme-filter:checked')).map(cb => cb.value);

    const hasType = selectedTypes.length > 0;
    const hasTheme = selectedThemes.length > 0;

    activeDeck = allCards.filter(card => {
        const cardTime = parseDate(card.date).getTime();
        const inRange = cardTime >= minVal && cardTime <= maxVal;

        const typeMatch = hasType && selectedTypes.includes(getTypeKeyOfCard(card));
        const themeMatch = hasTheme && card.theme && selectedThemes.includes(card.theme);

        let contentMatch;
        if (!hasType && !hasTheme) {
            contentMatch = true;               // aucune famille → tout passe
        } else {
            contentMatch = typeMatch || themeMatch;  // OR entre types et thèmes
        }

        return inRange && contentMatch;
    });

    buildVocabulary();
    initSession();
    updateToggleVisibility();
}

// ==========================================
// VISIBILITÉ DU TOGGLE "INVERSER"
// ==========================================
function updateToggleVisibility() {
    toggleContainer.style.display =
        activeDeck.some(c => isReversibleType(c.type)) ? 'flex' : 'none';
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
    let deckToUse = [...activeDeck];
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);

    // Inversion (trad et voc uniquement)
    if (reverseToggle.checked) {
        const reversedDeck = [];
        deckToUse.forEach(card => {
            if (isReversibleType(card.type)) {
                if (card.type.startsWith('voc')) {
                    // voc-xx inversé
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
                    // trad inversé : une carte par langue cible
                    const cardLangs = getCardLangKeys(card);
                    const langues = selectedLangs.length
                        ? cardLangs.filter(l => selectedLangs.includes(l))
                        : cardLangs;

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

console.log("session.js > related colored");
