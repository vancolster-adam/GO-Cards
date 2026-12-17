// ==========================================
// COMPTEURS DE FILTRES
// ==========================================
function updateFilterCounts() {
    // 1. Types
    const types = {
        'trad': 'Translation', 'gr': 'Grammar',
        'voc': 'Vocabulry', 'read': 'Reading', 'def': 'Definition'
    };
    Object.keys(types).forEach(type => {
        const count = allCards.filter(c => c.type.startsWith(type)).length;
        const input = document.querySelector(`.type-filter[value="${type}"]`);
        if (input && input.nextElementSibling) {
            input.nextElementSibling.textContent = `${types[type]} (${count})`;
        }
    });

    // 2. Langues
    const languages = {
        'sv': 'Svenska', 'en': 'English', 'fr': 'Français', 'es': 'Español',
        'it': 'Italiano', 'ja': '日本語', 'zh': '中文', 'he': 'עברית',
        'ar': 'العربية', 'pt': 'Português', 'ru': 'Русский', 'el': 'Ελληνικά'
    };
    Object.keys(languages).forEach(lang => {
        const count = allCards.filter(c => c[lang] !== undefined || c.type.endsWith(`-${lang}`)).length;
        const input = document.querySelector(`.lang-filter[value="${lang}"]`);
        if (input && input.nextElementSibling) {
            input.nextElementSibling.textContent = `${languages[lang]} (${count})`;
        }
    });

    // 3. Thèmes (uniquement pour les cartes def-*)
    const themes = [...new Set(
        allCards.filter(c => c.type.startsWith('def') && c.theme).map(c => c.theme)
    )].sort();
    const themeContainer = document.getElementById('themeFilters');
    if (themeContainer) {
        themeContainer.innerHTML = '';
        themes.forEach(theme => {
            const count = allCards.filter(c => c.type.startsWith('def') && c.theme === theme).length;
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
        const themeMatch = !card.type.startsWith('def') || !card.theme || selectedThemes.includes(card.theme);
        return cardTime >= minVal && cardTime <= maxVal && typeMatch && themeMatch;
    });
    buildVocabulary();
    initSession();
}

// ==========================================
// VISIBILITÉ DU TOGGLE "INVERSER"
// ==========================================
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
