// ==========================================
// CONFIGURATION DES FILTRES
// Ajoute/retire ici pour modifier l'UI.
// ==========================================
const CARD_TYPES = {
    'trad': 'Translation',
    'voc': 'Vocabulary',
    'gr': 'Grammar',
    'read': 'Reading',
    'def': 'Definition'
};

const LANGUAGES = {
    'sv': 'Svenska',
    'en': 'English',
    'fr': 'Français',
    'es': 'Español',
    'it': 'Italiano',
    'ja': '日本語',
    'zh': '中文',
    'he': 'עברית',
    'ar': 'العربية',
    'pt': 'Português',
    'ru': 'Русский',
    'el': 'Ελληνικά'
};

// ==========================================
// CONSTRUCTION DU FOOTER
// Exécuté au chargement du script, AVANT
// card-behavior.js (qui capture les refs DOM).
// ==========================================
function buildFooter() {
    const footer = document.getElementById('filterBanner');
    if (!footer) return;

    footer.innerHTML = `
        <div class="filter-row">
            <span class="filter-label">Types :</span>
            <div id="typeFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row">
            <span class="filter-label">Langues :</span>
            <div id="langFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row">
            <span class="filter-label">Thèmes :</span>
            <div id="themeFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row date-row">
            <span class="filter-label">Période :</span>
            <span id="dateDisplayStart" class="date-display">--/--/----</span>
            <div class="timeline-container">
                <div class="timeline-years" id="timelineYears"></div>
                <div class="slider-container">
                    <div class="slider-track">
                        <div class="timeline-ticks" id="timelineTicks"></div>
                    </div>
                    <input type="range" id="dateMin" min="0" max="100" value="0">
                    <input type="range" id="dateMax" min="0" max="100" value="100">
                </div>
            </div>
            <span id="dateDisplayEnd" class="date-display">--/--/----</span>
        </div>
    `;

    // Pills de type (tous cochés par défaut, y compris def)
    const typeContainer = document.getElementById('typeFilters');
    Object.entries(CARD_TYPES).forEach(([key, label]) => {
        const pill = document.createElement('label');
        pill.className = 'pill';
        pill.innerHTML = `<input type="checkbox" class="type-filter" checked value="${key}"><span>${label}</span>`;
        typeContainer.appendChild(pill);
    });

    // Pills de langue (toutes cochées)
    const langContainer = document.getElementById('langFilters');
    Object.entries(LANGUAGES).forEach(([key, label]) => {
        const pill = document.createElement('label');
        pill.className = 'pill';
        pill.innerHTML = `<input type="checkbox" class="lang-filter" checked value="${key}"><span>${label}</span>`;
        langContainer.appendChild(pill);
    });
}

buildFooter();
