// ==========================================
//   Alphabets
// ==========================================
const ALPHA_LATIN   = 'abcdefghijklmnopqrstuvwxyz';
const ALPHA_SWEDISH = ALPHA_LATIN + 'åäö';
const ALPHA_ARABIC  = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
const ALPHA_HEBREW  = 'אבגדהוזחטיכלמנסעפצקרשת';
const ALPHA_HIRAGANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';

/**
 * Génère des chemins "prefix + lettre + ext"
 * @param {string} prefix   ex: 'data/en_def_'
 * @param {string} letters  alphabet à parcourir
 * @param {string} ext      extension (défaut: '.js')
 */
function gen(prefix, letters = ALPHA_LATIN, ext = '.js') {
    return [...letters].map(l => `${prefix}${l}${ext}`);
}

const DATA_FILES = [
    // ---- Reading / Coding / Grammar / Trad / Books : explicites ----
    'data/Reading/euro_script_1.js',
    'data/Coding/js_cd_1.js',
    'data/Grammar/sv_gr_1.js',
    'data/Translations/trad_04_11_2026.js',
    'data/Translations/trad_12_2026.js',
    'data/Translations/eng_trad.js',
    'data/Translations/SVT_En pilgrims död_tr.js',
    // 'data/Translations/trad_00_daring-translations.js',

    // ---- AR_VOC ----
    ...gen('data/ar_voc_', ALPHA_ARABIC),
    'data/ar_def_.js',

    // ---- EN_DEF ----
    ...gen('data/en_def_'),

    // ---- EN_VOC ----
    ...gen('data/en_voc_'),

    // ---- ES_VOC ----
    ...gen('data/es_voc_'),

    // ---- FR_DEF ----
    ...gen('data/fr_def_'),

    // ---- HE_VOC ----
    ...gen('data/he_voc_', ALPHA_HEBREW),

    // ---- IT_VOC ----
    ...gen('data/it_voc_'),

    // ---- JA_VOC ----
    ...gen('data/ja_voc_', ALPHA_HIRAGANA),

    // ---- SV_VOC ----
    ...gen('data/sv_voc_', ALPHA_SWEDISH),

    // ---- BOOKS ----
    'data/other_france_sauvage.js',
];

console.log("list.js > död");
