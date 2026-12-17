// ==========================================
// ÉTAT GLOBAL
// ==========================================
let allCards = [];
let activeDeck = [];
let sessionCards = [];
let currentCard = null;
let isAnimating = false;
let vocabDictionary = [];

// ==========================================
// CONSTANTES
// ==========================================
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
// RÉFÉRENCES DOM (partagées entre les modules)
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
// COMPORTEMENT DES TYPES DE CARTES
// ==========================================

// Types avec une seule réponse cible (une seule langue) :
// voc-xx, gr-xx, read-xx, def-xx
function isSingleAnswerType(type) {
    return type.startsWith('voc') || type.startsWith('gr')
        || type.startsWith('read') || type.startsWith('def');
}

// Types inversables (recto/verso) : trad et voc-xx
function isReversibleType(type) {
    return type === 'trad' || type.startsWith('voc');
}

// Extrait la langue depuis le type (ex: 'voc-sv' -> 'sv'). Fallback 'en'.
function getLangKeyFromType(type) {
    return type.split('-')[1] || 'en';
}

// Retourne la liste des langues cibles non maîtrisées pour une carte
function getTargetLangs(card, selectedLangs) {
    if (isSingleAnswerType(card.type)) {
        const langKey = getLangKeyFromType(card.type);
        return card.langStatus[langKey].stage < 3 ? [langKey] : [];
    }
    return Object.keys(card.langStatus).filter(lang =>
        card.langStatus[lang].stage < 3 && selectedLangs.includes(lang)
    );
}

// Initialise le langStatus d'une carte selon son type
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

// Vrai si la carte est maîtrisée pour la sélection courante
function isCardMastered(card, selectedLangs) {
    return getTargetLangs(card, selectedLangs).length === 0;
}
