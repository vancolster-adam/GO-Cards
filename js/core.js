// Registre unique des comportements par type de carte.
// - multi        : plusieurs langues cibles (trad)
// - reversal     : 'swap' (échange Q/R) | 'exercise' (échange d'exercice) | null
// - coding       : carte de code (affichage monospace, detection cd-*)
// - input        : saisie écrite au recto (forms)
// - feedsVocab   : alimente vocabDictionary (surlignage + tooltips)
const CARD_TYPES = {
    trad:  { label: 'Translation', multi: true,  reversal: 'swap'     },
    voc:   { label: 'Vocabulary',  multi: false, reversal: 'swap', feedsVocab: true },
    gr:    { label: 'Grammar',     multi: false, reversal: null       },
    read:  { label: 'Reading',     multi: false, reversal: null       },
    def:   { label: 'Definition',  multi: false, reversal: 'swap'     },
    cd:    { label: 'Coding',      multi: false, reversal: 'exercise', coding: true },
    forms: { label: 'Forms',       multi: false, reversal: null, input: true },
};


const LANGUAGES = {
    'sv': 'Svenska', 'en': 'English', 'fr': 'Français', 'es': 'Español',
    'it': 'Italiano', 'ja': '日本語', 'zh': '中文', 'he': 'עברית',
    'ar': 'العربية', 'pt': 'Português', 'ru': 'Русский', 'el': 'Ελληνικά',
    'js': 'JavaScript', 'css': 'CSS', 'html': 'HTML'
};

// ==========================================
// LEVEL SYSTEMS
// ==========================================

const LEVEL_SYSTEMS = {
    cefr: {
        label: 'CEFR',
        fullName: 'Common European Framework of Reference for Languages',
        levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    },
    jlpt: {
        label: 'JLPT',
        fullName: 'Japanese-Language Proficiency Test',
        levels: ['JLPT 5', 'JLPT 4', 'JLPT 3', 'JLPT 2', 'JLPT 1'],
    },
    hsk: {
        label: 'HSK',
        fullName: 'Hanyu Shuiping Kaoshi',
        levels: ['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6'],
    },
    numeric: {
        label: 'Numeric',
        fullName: 'Numeric levels',
        levels: null,   // détecté dynamiquement
    },
};

// Vrai si la valeur de level est un entier (ex. "1", 2, "3")
// Utilisé pour le système `numeric` (levels: null)
function isNumericLevel(level) {
    if (level === undefined || level === null) return false;
    return /^\d+$/.test(String(level).trim());
}

const excludedLangs = new Set();
const excludedThemes = new Set();

// (DATA_FILES est défini dans list.js, chargé avant core.js)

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
// CONSTRUCTION DU FOOTER (structure seule)
// Les pills sont créées plus tard par renderFilterPills()
// ==========================================
function buildPreSessionFilter() {
    const footer = document.getElementById('preSessionFilter');
    if (!footer) return;

    footer.innerHTML = `
        <div class="filter-row">
            <span class="filter-label">Types</span>
            <div id="typeFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row">
            <span class="filter-label">Languages</span>
            <div id="langFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row">
            <span class="filter-label">Themes</span>
            <div id="themeFilters" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        </div>
        <div class="filter-row date-row">
            <span class="filter-label">Dates</span>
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
}
buildPreSessionFilter();

// ==========================================
// ÉTAT GLOBAL
// ==========================================
let allCards = [];
let activeDeck = [];
let sessionCards = [];
let currentCard = null;
let isAnimating = false;
let vocabDictionary = [];
let uiState = 'question';    // 'question' | 'revealed' | 'checked' | 'done' | 'hidden'
let formsCheckResult = null; // null | 'correct' | 'wrong'
let selectedLevel = null;   // null = tous les niveaux
let allLevels = [];          // ← AJOUT : liste exhaustive (strings, triées)
let levelsBySystem = {};   // { cefr: [...], jlpt: [...], numeric: [...] }

const DELAY_10M = 10 * 1000;
const DELAY_20M = 20 * 1000;

const langInfo = {
    'it': { label: 'IT', class: 'badge-it' }, 'es': { label: 'ES', class: 'badge-es' },
    'sv': { label: 'SV', class: 'badge-sv' }, 'ja': { label: 'JA', class: 'badge-ja' },
    'zh': { label: 'ZH', class: 'badge-zh' }, 'he': { label: 'HE', class: 'badge-he' },
    'ar': { label: 'AR', class: 'badge-ar' }, 'pt': { label: 'PT', class: 'badge-pt' },
    'en': { label: 'EN', class: 'badge-en' }, 'fr': { label: 'FR', class: 'badge-fr' },
    'ru': { label: 'RU', class: 'badge-ru' }, 'el': { label: 'EL', class: 'badge-el' },
    'js': { label: 'JS', class: 'badge-js' },
    'css': { label: 'CSS', class: 'badge-css' },
    'html': { label: 'HTML', class: 'badge-html' }
};

// ==========================================
// RÉFÉRENCES DOM (après buildPreSessionFilter + ensureTooltip)
// ==========================================
const frontText = document.getElementById('frontText');
const frontFlags = document.getElementById('frontFlags');
const backFlags = document.getElementById('backFlags');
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
    return new Promise((resolve) => {
        if (DATA_FILES.length === 0) { resolve(); return; }

        let done = 0;
        const missing = {};   // préfixe -> [lettres]  |  'explicite' -> [fichiers]

        const finishOne = () => {
            done++;
            if (done === DATA_FILES.length) {
                const entries = Object.entries(missing);
                if (entries.length > 0) {
                    console.warn(
                        '📁 doc manquant : ' +
                        entries.map(([p, arr]) => `${p} (${arr.join(', ')})`).join(', ')
                    );
                }
                resolve();
            }
        };

        DATA_FILES.forEach(file => {
            const script = document.createElement('script');
            script.src = file;
            script.async = false;

            script.onload = () => finishOne();

            script.onerror = () => {
                const prefix = (typeof PATH_PREFIX !== 'undefined' && PATH_PREFIX.get(file)) || null;
                if (prefix) {
                    // Fichier généré : on extrait la lettre entre le préfixe et ".js"
                    const letter = file.slice(prefix.length, file.length - 3);
                    (missing[prefix] ||= []).push(letter);
                } else {
                    // Fichier explicite : on garde le chemin complet
                    (missing['explicite'] ||= []).push(file);
                }
                script.remove();
                finishOne();
            };

            document.head.appendChild(script);
        });
    });
}
// ==========================================
// UTILITAIRES DE DATES
// ==========================================
function parseDate(str) {
    if (!str || str === "???") return new Date();
    const [d, m, y] = str.split('/');
    return new Date(y, m - 1, d);
}

function formatDate(timestamp) {
    const d = new Date(timestamp);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// ==========================================
// GÉNÉRATION DES IDS DE CARTES
// id carte = <id du deck>_<numéro de la carte>
// Si le deck n'a pas d'id → son name sert d'id
// ==========================================
function resolveDeckId(deck, deckIndex) {
    return deck.id || deck.name || `deck-${deckIndex + 1}`;
}

function generateCardId(deckId, cardIndex) {
    return `${deckId}_${cardIndex + 1}`;
}

// ==========================================
// NORMALISATION DES DECKS -> allCards
// Héritage : card.theme > deck.defaultTheme
//            card.date  > deck.defaultDate
//            card.type  > deck.defaultType
// ==========================================
function processDeckData() {
    allCards = [];
    const deckData = window.deckData || [];
    deckData.forEach((deck, deckIndex) => {
        const deckId = resolveDeckId(deck, deckIndex);
        const deckDate = (deck.defaultDate && deck.defaultDate !== "???")
            ? deck.defaultDate
            : formatDate(Date.now());
        const deckTheme = deck.defaultTheme || null;
        const deckType = deck.defaultType || null;

        if (deck.cards && Array.isArray(deck.cards)) {
            deck.cards.forEach((card, cardIndex) => {
                allCards.push({
                    ...card,
                    id: generateCardId(deckId, cardIndex),
                    type: card.type || deckType,   // direct ou défaut du deck
                    date: card.date || deckDate,
                    theme: card.theme || deckTheme,
                    deckId,
                    deckName: deck.name
                });
            });
        }
    });
}
// ==========================================
// PARSING DU TYPE DE CARTE
// Règle unique : "xxx-yy" = type "xxx" + langue "yy"
// Exemple : "voc-sv" → { typeKey: "voc", langKey: "sv" }
//           "trad"   → { typeKey: "trad", langKey: null }
// ==========================================
function parseCardType(type) {
    if (!type) return { typeKey: '', langKey: null };
    const parts = type.split('-');
    return {
        typeKey: parts[0] || '',
        langKey: parts[1] || null
    };
}

// Clés qui ne sont JAMAIS des langues
const NON_LANG_KEYS = [
    'id', 'type', 'date', 'front', 'deckId', 'deckName', 'theme',
    'answer', 'detect', 'detect-only', 'detect-all', 'detect-off',
    'base', 'level', 'tags', 'grammarSourceId',
    'isReversed', 'reversedLang', 'originalText', 'originalTrad',
    'isCodingReversed', 'originalCode'
];

// Type d'une carte (ex: "voc-sv" → "voc")
function getTypeKeyOfCard(card) {
    return parseCardType(card.type).typeKey;
}

// Toutes les langues d'une carte :
// - les clés de l'objet (ex: "sv", "it", "es"... pour trad)
// - le suffixe du type (ex: "sv" pour voc-sv, gr-sv, read-ru, def-fr...)
function getCardLangKeys(card) {
    const keys = new Set();
    Object.keys(card).forEach(k => {
        if (!NON_LANG_KEYS.includes(k)) keys.add(k);
    });
    const { langKey } = parseCardType(card.type);
    if (langKey) keys.add(langKey);
    return [...keys];
}

// ==========================================
// RÈGLES DE TYPES DE CARTES
// ==========================================

// Lookup dans le registre. Retourne null si le type est inconnu.
function getTypeDef(type) {
    const { typeKey } = parseCardType(type);
    return CARD_TYPES[typeKey] || null;
}

function isKnownType(type) {
    return !!getTypeDef(type);
}

function isMultiAnswerType(type) {
    const def = getTypeDef(type);
    return def ? !!def.multi : false;
}

function isSingleAnswerType(type) {
    return isKnownType(type) && !isMultiAnswerType(type);
}

function isReversibleType(type) {
    return getReversalKind(type) !== null;
}

// 'swap' | 'exercise' | null
function getReversalKind(type) {
    const def = getTypeDef(type);
    return def ? (def.reversal || null) : null;
}

function isCodingType(type) {
    const def = getTypeDef(type);
    return def ? !!def.coding : false;
}

function isInputType(type) {
    const def = getTypeDef(type);
    return def ? !!def.input : false;
}

// Desktop = PC (le breakpoint mobile CSS est à 768px)
function isDesktopView() {
    return window.matchMedia('(min-width: 769px)').matches;
}

// Langue cible pour les types mono-réponse
function getLangKeyFromType(type) {
    return parseCardType(type).langKey || 'en';
}

// Initialise langStatus d'une carte
function initLangStatus(card) {
    const langStatus = {};
    if (isSingleAnswerType(card.type)) {
        const langKey = getLangKeyFromType(card.type);
        langStatus[langKey] = { stage: 0, dueTime: 0 };
    } else {
        getCardLangKeys(card).forEach(key => {
            langStatus[key] = { stage: 0, dueTime: 0 };
        });
    }
    return langStatus;
}

function getTargetLangs(card, selectedLangs) {   // selectedLangs ignoré
    if (isSingleAnswerType(card.type)) {
        const langKey = getLangKeyFromType(card.type);
        if (excludedLangs.has(langKey)) return [];
        return (card.langStatus[langKey] && card.langStatus[langKey].stage < 3) ? [langKey] : [];
    }
    return Object.keys(card.langStatus)
        .filter(lang =>
            !excludedLangs.has(lang)
            && card.langStatus[lang]
            && card.langStatus[lang].stage < 3
        )
        .sort();
}

// Vrai si la carte est maîtrisée pour la sélection courante
function isCardMastered(card, selectedLangs) {
    return getTargetLangs(card, selectedLangs).length === 0;
}

console.log("core.js > v9");
