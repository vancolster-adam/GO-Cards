// =========================================
// FILTRES
// =========================================
function updateFilterCounts() {
    // 1. Types
    const types = { 'trad': 'Translation', 'gr': 'Grammar', 'voc': 'Vocabulry', 'read': 'Reading', 'def': 'Definition' };
    Object.keys(types).forEach(type => {
        const count = allCards.filter(c => c.type.startsWith(type)).length;
        const input = document.querySelector(`.type-filter[value="${type}"]`);
        if (input && input.nextElementSibling)
            input.nextElementSibling.textContent = `${types[type]} (${count})`;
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
        if (input && input.nextElementSibling)
            input.nextElementSibling.textContent = `${languages[lang]} (${count})`;
    });

    // 3. Thèmes (uniquement pour def-*)
    const themes = [...new Set(allCards
        .filter(c => c.type.startsWith('def') && c.theme)
        .map(c => c.theme))].sort();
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
            cb.addEventListener('change', () => { updateActiveDeck(); });
        });
    }
}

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

function updateToggleVisibility() {
    const selectedTypes = Array.from(document.querySelectorAll('.type-filter:checked')).map(cb => cb.value);
    if (selectedTypes.includes('trad') || selectedTypes.includes('voc'))
        toggleContainer.style.display = 'flex';
    else
        toggleContainer.style.display = 'none';
}
