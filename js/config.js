// =========================================
// CONSTANTES
// =========================================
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

// Clés de base à ignorer pour trouver les langues d'une carte trad
const TRAD_BASIC_META = ['id', 'type', 'date', 'front', 'deckId', 'deckName'];

// Clés à ignorer lors de la construction de langStatus (inclut les champs de reversal)
const TRAD_EXCLUDED_KEYS = [
    'id', 'type', 'date', 'front', 'isReversed', 'reversedLang',
    'originalText', 'originalTrad', 'detect', 'detect-all', 'detect-off',
    'deckId', 'deckName', 'answer', 'theme'
];

// =========================================
// REGISTRE DES TYPES DE CARTES
// Chaque fichier card-*.js appelle registerCardType(...)
// =========================================
const CardTypes = {};

function registerCardType(prefix, handler) {
    CardTypes[prefix] = handler;
}

function getCardType(card) {
    const prefix = card.type.split('-')[0];
    return CardTypes[prefix] || null;
}
