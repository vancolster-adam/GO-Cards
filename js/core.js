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
    'sv': 'Svenska', 'en': 'English', 'fr': 'Français', 'es': 'Español',
    'it': 'Italiano', 'ja': '日本語', 'zh': '中文', 'he': 'עברית',
    'ar': 'العربية', 'pt': 'Português', 'ru': 'Русский', 'el': 'Ελληνικά'
};

// ==========================================
// S'ASSURER QUE LE TOOLTIP EXISTE
// (créé par JS pour garder index.html minimal)
// ==========================================
function ensureTooltip() {
    if (!document.getElementById('global-tooltip')) {
        const t = document.createElement('div');
        t.id = 'global-tooltip';
        document.body.appendChild(t);
    }
}
ensureTooltip();

// ==========================================
// CONSTRUCTION DU FOOTER
// ⚠️ Doit s'exécuter AVANT la capture des refs DOM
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

    const typeContainer = document.getElementById('typeFilters');
    Object.entries(CARD_TYPES).forEach(([key, label]) => {
        const pill = document.createElement('label');
        pill.className = 'pill';
        const checked = (key === 'trad') ? 'checked' : '';
        pill.innerHTML = `<input type="checkbox" class="type-filter" ${checked} value="${key}"><span>${label}</span>`;
        typeContainer.appendChild(pill);
    });

    const langContainer = document.getElementById('langFilters');
    Object.entries(LANGUAGES).forEach(([key, label]) => {
        const pill = document.createElement('label');
        pill.className = 'pill';
        pill.innerHTML = `<input type="checkbox" class="lang-filter" checked value="${key}"><span>${label}</span>`;
        langContainer.appendChild(pill);
    });
}
buildFooter();

// ==========================================
// ÉTAT GLOBAL
// ==========================================
let allCards = [];
let activeDeck = [];
let sessionCards = [];
let currentCard = null;
let isAnimating = false;
let vocabDictionary = [];

const DELAY_10M = 10 * 1000;
const DELAY_20M = 20 * 1000;

const langInfo = {
    'it': { label: 'IT', class: 'badge-it' }, 'es': { label: 'ES', class: 'badge-es' },
    'sv': { label: 'SV', class: 'badge-sv' }, 'ja': { label: 'JA', class: 'badge-ja' },
    'zh': { label: 'ZH', class: 'badge-zh' }, 'he': { label: 'HE', class: 'badge-he' },
    'ar': { label: 'AR', class: 'badge-ar' }, 'pt': { label: 'PT', class: 'badge-pt' },
    'en': { label: 'EN', class: 'badge-en' }, 'fr': { label: 'FR', class: 'badge-fr' },
    'ru': { label: 'RU', class: 'badge-ru' }, 'el': { label: 'EL', class: 'badge-el' }
};

// ==========================================
// RÉFÉRENCES DOM (après buildFooter)
// ==========================================
const frontText = document.getElementById('frontText');
const frontFlags = document.getElementById('frontFlags');
const answersContainer = document.getElementById('answersContainer');
const cardInner = document.getElementById('cardInner');
const btnTrue = document.getElementById('btnTrue');
const btnFalse = document.getElementById('btnFalse');
const btnValidate = document.getElementById('btnValidate');
const btnRestart = document.getElementById('btnRestart');
const countEnCours = document.querySelector('.en-cours .count');
const countConnus = document.querySelector('.connus .count');
const reverseToggle = document.getElementById('reverseCardToggle');
const toggleContainer = document.getElementById('toggleContainer');
const dateMinInput = document.getElementById('dateMin');
const dateMaxInput = document.getElementById('dateMax');
const dateDisplayStart = document.getElementById('dateDisplayStart');
const dateDisplayEnd = document.getElementById('dateDisplayEnd');
const tooltipEl = document.getElementById('global-tooltip');

// ==========================================
// CHARGEMENT DES DONNÉES
// ==========================================
function loadDataFiles() {
    return new Promise((resolve, reject) => {
        if (DATA_FILES.length === 0) { resolve(); return; }
        let loaded = 0;
        DATA_FILES.forEach(file => {
            const script = document.createElement('script');
            script.src = file;
            script.async = false;
            script.onload = () => { loaded++; if (loaded === DATA_FILES.length) resolve(); };
            script.onerror = () => reject(new Error(`Impossible de charger ${file}`));
            document.head.appendChild(script);
        });
    });
}

function parseDate(str) {
    if (!str || str === "???") return new Date();
    const [d, m, y] = str.split('/');
    return new Date(y, m - 1, d);
}

function formatDate(timestamp) {
    const d = new Date(timestamp);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// Normalisation : héritage thème + date depuis le deck
function processDeckData() {
    allCards = [];
    const deckData = window.deckData || [];
    deckData.forEach(deck => {
        const deckDate = (deck.defaultDate && deck.defaultDate !== "???")
            ? deck.defaultDate
            : formatDate(Date.now());
        const deckTheme = deck.defaultTheme || null;

        if (deck.cards && Array.isArray(deck.cards)) {
            deck.cards.forEach(card => {
                allCards.push({
                    ...card,
                    date: card.date || deckDate,
                    theme: card.theme || deckTheme,   // ⬅ NOUVEAU : override carte > défaut deck
                    deckId: deck.id,
                    deckName: deck.name
                });
            });
        }
    });
}

// ==========================================
// RÈGLES DE TYPES DE CARTES
// ==========================================
function isSingleAnswerType(type) {
    return type.startsWith('voc') || type.startsWith('gr')
        || type.startsWith('read') || type.startsWith('def');
}

function isReversibleType(type) {
    return type === 'trad' || type.startsWith('voc');
}

function getLangKeyFromType(type) {
    return type.split('-')[1] || 'en';
}

function getTargetLangs(card, selectedLangs) {
    if (isSingleAnswerType(card.type)) {
        const langKey = getLangKeyFromType(card.type);
        return card.langStatus[langKey].stage < 3 ? [langKey] : [];
    }
    return Object.keys(card.langStatus).filter(lang =>
        card.langStatus[lang].stage < 3 && selectedLangs.includes(lang)
    );
}

function initLangStatus(card) {
    const langStatus = {};
    if (isSingleAnswerType(card.type)) {
        const langKey = getLangKeyFromType(card.type);
        langStatus[langKey] = { stage: 0, dueTime: 0 };
    } else {
        const excluded = ['id', 'type', 'date', 'front', 'isReversed', 'reversedLang',
            'originalText', 'originalTrad', 'detect', 'detect-all', 'detect-off',
            'deckId', 'deckName', 'answer', 'theme'];
        Object.keys(card).forEach(key => {
            if (!excluded.includes(key)) langStatus[key] = { stage: 0, dueTime: 0 };
        });
    }
    return langStatus;
}

function isCardMastered(card, selectedLangs) {
    return getTargetLangs(card, selectedLangs).length === 0;
}

console.log("core.js > Start + tooltip");
