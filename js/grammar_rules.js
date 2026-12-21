// ==========================================
// TAGS : 1 tag = 1 notion (atomique)
// ==========================================
const TAG_INFO = {
  tense: {
    pres: { sv: 'presens',    ja: '現在' },
    pret: { sv: 'preteritum' },
    past: { ja: '過去' }
  },
  polarity: {
    neg: { sv: 'negation', ja: '否定' }
  },
  honorific: {
    honor: { sv: 'artig', ja: '丁寧形' }
  },
  mood: {
    imp:       { sv: 'imperativ', ja: '命令形' },
    cond:      { ja: '条件形' },
    vol:       { ja: '意志形' },
    potential: { ja: '可能形' }
  },
  voice: {
    pass: { sv: 'passiv', ja: '受身' }
  },
  nonfinite: {
    inf:  { sv: 'infinitiv' },
    sup:  { sv: 'supinum' },
    part: { sv: 'particip' },
    te:   { ja: 'て形' }
  },
  form: {
    term: { ja: '終止形' },
    attr: { ja: '連体形' }
  },
  number: {
    pl: { sv: 'plural' }
  },
  gender: {
    utr:  { sv: 'utrum' },
    neut: { sv: 'neutrum' }
  }
};

// ==========================================
// GODAN : transformation de la base selon la rangée
// ==========================================
const GODAN_STEMS = {
  'う': { u: 'う', i: 'い', a: 'わ', e: 'え', o: 'お', t: 'っ' },
  'く': { u: 'く', i: 'き', a: 'か', e: 'け', o: 'こ', t: 'い' },
  'ぐ': { u: 'ぐ', i: 'ぎ', a: 'が', e: 'げ', o: 'ご', t: 'い' },
  'す': { u: 'す', i: 'し', a: 'さ', e: 'せ', o: 'そ', t: 'し' },
  'つ': { u: 'つ', i: 'ち', a: 'た', e: 'て', o: 'と', t: 'っ' },
  'ぬ': { u: 'ぬ', i: 'に', a: 'な', e: 'ね', o: 'の', t: 'ん' },
  'ぶ': { u: 'ぶ', i: 'び', a: 'ば', e: 'べ', o: 'ぼ', t: 'ん' },
  'む': { u: 'む', i: 'み', a: 'ま', e: 'め', o: 'も', t: 'ん' },
  'る': { u: 'る', i: 'り', a: 'ら', e: 'れ', o: 'ろ', t: 'っ' }
};

// ==========================================
// RÈGLES DE GÉNÉRATION
// ==========================================
const GRAMMAR_RULES = {
  sv: {
    verb: {
      'grupp 1': {
        base_change: null,
        variations: [
          { suffix: 'a',    tags: ['inf', 'imp'], level: 1 },
          { suffix: 'ad',   tags: ['part', 'pret', 'utr'] },
          { suffix: 'ade',  tags: ['pret', 'part', 'pl'], level: 1 },
          { suffix: 'ades', tags: ['pret', 'pass'] },
          { suffix: 'ande', tags: ['part', 'pres'] },
          { suffix: 'ar',   tags: ['pres'] },
          { suffix: 'as',   tags: ['inf', 'pres', 'pass'] },
          { suffix: 'at',   tags: ['sup', 'part', 'pret', 'neut'] },
          { suffix: 'ats',  tags: ['sup', 'pass'] }
        ]
      }
    }
  },

  ja: {
    '動詞': {
      common: [
        { row: 'i', suffix: 'ます',         tags: ['honor', 'pres'], level: 1 },
        { row: 'i', suffix: 'ました',       tags: ['honor', 'past'], level: 1  },
        { row: 'i', suffix: 'ません',       tags: ['honor', 'neg', 'pres'], level: 1  },
        { row: 'i', suffix: 'ませんでした',  tags: ['honor', 'neg', 'past'], level: 1  },
        { row: 'i', suffix: 'ましょう',     tags: ['honor', 'vol'], level: 1  },
        { row: 'a', suffix: 'ない',         tags: ['neg', 'pres'], level: 1  },
        { row: 'a', suffix: 'なかった',     tags: ['neg', 'past'], level: 1  },
        { row: 't', suffix: 'た',           tags: ['past'], level: 1  },
        { row: 't', suffix: 'て',           tags: ['te'], level: 1  }
      ],

      '一段動詞': {
        base_change: null,
        variations: [
          { suffix: 'る',     tags: ['term', 'attr'] },
          { suffix: 'れば',   tags: ['cond'] },
          { suffix: 'よう',   tags: ['vol'] },
          { suffix: 'ろ',     tags: ['imp'], level: 2 },
          { suffix: 'られる', tags: ['potential'], level: 3 }
        ]
      },

      '五段動詞': {
        base_change: 'godan',
        variations: [
          { row: 'u', suffix: '',   tags: ['term', 'attr'] },
          { row: 'e', suffix: 'ば', tags: ['cond'] },
          { row: 'o', suffix: 'う', tags: ['vol'] },
          { row: 'e', suffix: '',   tags: ['imp'] },
          { row: 'e', suffix: 'る', tags: ['potential'] }
        ]
      }
    }
  }
};
console.log("gr_rules.js > v5");
