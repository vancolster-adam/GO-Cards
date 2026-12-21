// grammar_rules.js
// Tags courts (anglais) :
//   inf, imp, pres, pret, sup, pres_pass, pret_pass, sup_pass, inf_pass,
//   pres_part, ppart_utr, ppart_neu, ppart_pl
// (la correspondance tag -> mot complet par langue viendra plus tard)

const GRAMMAR_RULES = {
  sv: {
    verb: {
      'grupp 1': {
        variations: [
          { suffix: 'a',    tags: ['inf', 'imp'] },
          { suffix: 'ad',   tags: ['ppart_utr'] },
          { suffix: 'ade',  tags: ['pret', 'ppart_pl'] },
          { suffix: 'ades', tags: ['pret_pass'] },
          { suffix: 'ande', tags: ['pres_part'] },
          { suffix: 'ar',   tags: ['pres'] },
          { suffix: 'as',   tags: ['inf_pass', 'pres_pass'] },
          { suffix: 'at',   tags: ['sup', 'ppart_neu'] },
          { suffix: 'ats',  tags: ['sup_pass'] },
        ]
      }
    }
  }
};
