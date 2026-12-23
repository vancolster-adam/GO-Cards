//ui.js > v12
// ==========================================
// CONSTANTES & HELPERS DE DÉTECTION
// ==========================================

const CJK_LANGS = new Set(['ja', 'zh']);

const WORD_SEPARATORS = new Set([
    ' ', '\t', '\n', '\r', '\u00a0',
    '.', ',', ';', ':', '!', '?', '…',
    '"', "'", '«', '»', '„', '“', '”', '‹', '›',
    '-', '–', '—',
    '(', ')', '[', ']', '{', '}',
    '/', '\\', '|',
    '@', '&', '*', '+', '='
]);

function isCjkLang(lang) {
    return CJK_LANGS.has(lang);
}

function isSeparatorChar(ch) {
    return WORD_SEPARATORS.has(ch);
}

// ==========================================
// VOCABULAIRE & GRAMMAIRE
// ==========================================
function buildVocabulary() {
    vocabDictionary = [];
    allCards.filter(c => c.type.startsWith('voc')).forEach(card => {
        const parseList = (s) => s ? s.split(',').map(w => w.trim()).filter(w => w) : [];

        let definition = "Pas de définition", note = null, translit = null;
        if (card.answer) {
            const parsed = parseTranslation(card.answer);
            definition = parsed.text; note = parsed.note; translit = parsed.translit;
        }

        const { langKey } = parseCardType(card.type);

        vocabDictionary.push({
            word: card.front, definition, note, translit,
            base: parseList(card.base).length > 0 ? parseList(card.base) : [card.front],
            detectOnly: parseList(card['detect-only']),
            detectAll: parseList(card['detect-all']),
            detectOff: parseList(card['detect-off']),
            lang: langKey,
            pos: note
        });
    });
}

// Parcourt GRAMMAR_RULES[lang] récursivement et renvoie
// { node, parent } pour la clé === pos (parent utile pour `common`).
function findGrammarNode(lang, pos) {
    if (!pos) return null;
    if (typeof GRAMMAR_RULES === 'undefined') return null;
    const langRules = GRAMMAR_RULES[lang];
    if (!langRules) return null;

    function search(node) {
        if (!node || typeof node !== 'object') return null;
        for (const [key, val] of Object.entries(node)) {
            if (key === pos) return { node: val, parent: node }; // ⬅ parent: node
            const found = search(val);
            if (found) return found;
        }
        return null;
    }
    return search(langRules);
}

// Retourne toutes les formes générées à partir de `base` + règles [lang][pos].
// - fusionne `parent.common` + `node.variations`
// - applique `row` (via GODAN_STEMS) uniquement si `node.base_change === 'godan'`
// - `front` sert à déterminer la dernière kana (godan uniquement)
function getGeneratedForms(base, lang, pos, front) {
    if (!base || !lang || !pos) return [];
    const found = findGrammarNode(lang, pos);
    if (!found) return [];
    const { node, parent } = found;

    const common = (parent && Array.isArray(parent.common)) ? parent.common : [];
    const variations = [...common, ...(node.variations || [])];

    const isGodan = node.base_change === 'godan';
    const lastKana = front ? front.slice(-1) : null;

    const results = [];
    variations.forEach(v => {
        let stem = base;
        if (v.row && isGodan) {
            if (!lastKana) return;
            const rowMap = (typeof GODAN_STEMS !== 'undefined') ? GODAN_STEMS[lastKana] : null;
            if (!rowMap) return;
            const rowChar = rowMap[v.row];
            if (!rowChar) return;
            stem = base + rowChar;
        }
        results.push(stem + (v.suffix || ''));
    });

    return results;
}

// Traduit un tag via TAG_INFO dans la langue cible
function getTagLabel(tag, lang) {
    if (typeof TAG_INFO === 'undefined') return tag;
    for (const group of Object.values(TAG_INFO)) {
        if (group[tag]) {
            return group[tag][lang] || group[tag].en || tag;
        }
    }
    return tag;
}

// Génère les cartes forms-xx à partir des cartes voc-xx
function generateFormsCards() {
    if (typeof GRAMMAR_RULES === 'undefined') return;
    if (typeof GODAN_STEMS === 'undefined') return;

    const vocCards = allCards.filter(c => c.type.startsWith('voc'));
    const generated = [];

    vocCards.forEach(card => {
        const { langKey } = parseCardType(card.type);
        if (!langKey) return;

        const parsedAns = card.answer ? parseTranslation(card.answer) : null;
        const pos = parsedAns ? parsedAns.note : null;
        if (!pos) return;

        const found = findGrammarNode(langKey, pos);
        if (!found) return;
        const { node, parent } = found;

        const common = (parent && Array.isArray(parent.common)) ? parent.common : [];
        const variations = [...common, ...(node.variations || [])];
        if (variations.length === 0) return;

        let baseList = [];
        if (typeof card.base === 'string') {
            baseList = card.base.split(',').map(s => s.trim()).filter(Boolean);
        } else if (Array.isArray(card.base)) {
            baseList = card.base;
        }
        if (baseList.length === 0) baseList = [card.front];

        const isGodan = node.base_change === 'godan';
        const lastKana = card.front ? card.front.slice(-1) : null;

        baseList.forEach((base, bIdx) => {
            variations.forEach((v, idx) => {
                if (!v.level) return;   // pas de niveau → pas de carte
                let stem = base;
                if (v.row && isGodan) {
                    if (!lastKana || !GODAN_STEMS[lastKana]) return;
                    const rowChar = GODAN_STEMS[lastKana][v.row];
                    if (!rowChar) return;
                    stem = base + rowChar;
                }
                const form = stem + (v.suffix || '');
                if (!form) return;

                generated.push({
                    id: `${card.id}_forms_${bIdx}_${idx}`,
                    type: `forms-${langKey}`,
                    front: card.front,
                    answer: form,
                    tags: Array.isArray(v.tags) ? v.tags : [],
                    grammarSourceId: card.id,
                    date: card.date,
                    deckId: card.deckId,
                    deckName: card.deckName,
                    theme: card.theme,
                    level: v.level,
                });
            });
        });
    });

    allCards = allCards.concat(generated);
}

// ==========================================
// RECHERCHE DE TERMES
// ==========================================

// Trouve toutes les occurrences de `term` dans `text` (insensible à la casse).
// - requireBoundary=true  : mode "mot" (frontières obligatoires, sauf CJK)
// - requireBoundary=false : mode sous-chaîne pure
// - expandToWord=true     : étend le match jusqu'aux séparateurs (non-CJK)
function findTermOccurrences(text, term, lang, requireBoundary, expandToWord) {
    if (!term) return [];
    const lowerText = text.toLowerCase();
    const lowerTerm = term.toLowerCase();
    const cjk = isCjkLang(lang);
    const checkBoundary = requireBoundary && !cjk;
    const doExpand = expandToWord && !cjk;

    let firstNonSep = 0;
    while (firstNonSep < term.length && isSeparatorChar(term[firstNonSep])) firstNonSep++;
    let lastNonSep = term.length - 1;
    while (lastNonSep >= 0 && isSeparatorChar(term[lastNonSep])) lastNonSep--;
    if (firstNonSep > lastNonSep) return [];

    const results = [];
    const seen = new Set();
    let idx = 0;
    while ((idx = lowerText.indexOf(lowerTerm, idx)) !== -1) {
        let start = idx;
        let end = idx + term.length;
        let valid = true;
        if (checkBoundary) {
            const beforeOk = (firstNonSep > 0)
                ? true
                : (start === 0 || isSeparatorChar(text[start - 1]));
            const afterOk = (lastNonSep < term.length - 1)
                ? true
                : (end === text.length || isSeparatorChar(text[end]));
            valid = beforeOk && afterOk;
        }
        if (valid) {
            if (doExpand) {
                while (start > 0 && !isSeparatorChar(text[start - 1])) start--;
                while (end < text.length && !isSeparatorChar(text[end])) end++;
            }
            const key = start + ':' + end;
            if (!seen.has(key)) {
                seen.add(key);
                results.push({ start, end });
            }
        }
        idx += 1;
    }
    return results;
}

// Collecte tous les matches valides dans un texte.
// Priorité de résolution des chevauchements :
//   longueur > front > base > detect-all > detect-only
// detect-off bloque tout sauf front.
function collectMatchesInText(text) {
    if (!text) return [];

    const offOccurrences = [];
    vocabDictionary.forEach(vocab => {
        vocab.detectOff.forEach(term => {
            findTermOccurrences(text, term, vocab.lang, true)
                .forEach(o => offOccurrences.push(o));
        });
    });

    const matches = [];
    vocabDictionary.forEach(vocab => {
        // FRONT : mot entier, toujours actif
        findTermOccurrences(text, vocab.word, vocab.lang, true, false)
            .forEach(o => matches.push({ ...o, source: 'front' }));

        // BASE : formes générées par grammaire, mot entier
        vocab.base.forEach(b => {
            getGeneratedForms(b, vocab.lang, vocab.pos, vocab.word).forEach(form => {
                findTermOccurrences(text, form, vocab.lang, true, false)
                    .forEach(o => matches.push({ ...o, source: 'base' }));
            });
        });

        // DETECT-ONLY : substring pur, surligne uniquement la sous-chaîne
        vocab.detectOnly.forEach(term => {
            findTermOccurrences(text, term, vocab.lang, false, false)
                .forEach(o => matches.push({ ...o, source: 'detect-only' }));
        });

        // DETECT-ALL : substring + extension au mot entier (non-CJK)
        vocab.detectAll.forEach(term => {
            findTermOccurrences(text, term, vocab.lang, false, true)
                .forEach(o => matches.push({ ...o, source: 'detect-all' }));
        });
    });

    // detect-off bloque tout sauf front
    const filtered = matches.filter(m => {
        if (m.source === 'front') return true;
        return !offOccurrences.some(off => m.start < off.end && m.end > off.start);
    });

    // plus long gagne, puis front > base > detect-all > detect-only
    const priority = { front: 0, base: 1, 'detect-all': 2, 'detect-only': 3 };
    filtered.sort((a, b) => {
        const lenDiff = (b.end - b.start) - (a.end - a.start);
        if (lenDiff !== 0) return lenDiff;
        if (a.source !== b.source) return priority[a.source] - priority[b.source];
        return a.start - b.start;
    });

    const accepted = [];
    filtered.forEach(m => {
        if (!accepted.some(acc => m.start < acc.end && m.end > acc.start)) {
            accepted.push(m);
        }
    });

    accepted.sort((a, b) => a.start - b.start);
    return accepted;
}

// Trouve les infos de tooltip pour un mot (déjà extrait d'un span détecté)
function findWordInfo(word) {
    const lowerWord = word.toLowerCase();
    const results = [];
    vocabDictionary.forEach(vocab => {
        // front = toujours prioritaire (jamais bloqué par off)
        if (vocab.word.toLowerCase() === lowerWord) {
            results.push(vocab);
            return;
        }
        // detect-off bloque
        if (vocab.detectOff.some(t => lowerWord.includes(t.toLowerCase()))) return;

        const isBase = vocab.base.some(b =>
            getGeneratedForms(b, vocab.lang, vocab.pos, vocab.word)
                .some(f => f.toLowerCase() === lowerWord));
        const isOnly = vocab.detectOnly.some(t => lowerWord.includes(t.toLowerCase()));
        const isAll  = vocab.detectAll.some(t => lowerWord.includes(t.toLowerCase()));

        if (isBase || isOnly || isAll) results.push(vocab);
    });
    return results;
}

// Applique les surlignages dans un fragment HTML
function highlightText(html) {
    if (vocabDictionary.length === 0) return html;
    const div = document.createElement('div');
    div.innerHTML = html;

    const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) textNodes.push(node);

    textNodes.forEach(textNode => {
        const text = textNode.nodeValue;
        if (!text) return;

        const matches = collectMatchesInText(text);
        if (matches.length === 0) return;

        const fragment = document.createDocumentFragment();
        let cursor = 0;
        matches.forEach(m => {
            if (m.start > cursor) {
                fragment.appendChild(document.createTextNode(text.slice(cursor, m.start)));
            }
            const span = document.createElement('span');
            span.className = 'detect-word';
            span.setAttribute('data-text', text.slice(m.start, m.end));
            span.textContent = text.slice(m.start, m.end);
            fragment.appendChild(span);
            cursor = m.end;
        });
        if (cursor < text.length) {
            fragment.appendChild(document.createTextNode(text.slice(cursor)));
        }
        textNode.parentNode.replaceChild(fragment, textNode);
    });

    return div.innerHTML;
}

// ==========================================
// TOOLTIP
// ==========================================
function showTooltip(e, word) {
    if (!tooltipEl) return;
    const infos = findWordInfo(word);
    if (infos.length === 0) return;

    let html = '';
    infos.forEach(info => {
        html += `<div class="tooltip-item">`;
        html += `<span class="tooltip-word">${info.word}</span>`;
        if (info.translit) html += `<span class="tooltip-translit">[ ${info.translit} ]</span>`;
        html += `<div class="tooltip-def">${info.definition}</div>`;
        if (info.note) html += `<span class="tooltip-note">${info.note}</span>`;
        html += `</div>`;
    });

    tooltipEl.innerHTML = html;
    tooltipEl.style.pointerEvents = 'auto';
    tooltipEl.classList.add('visible');

    setTimeout(() => {
        const rect = e.target.getBoundingClientRect();
        let topPos = rect.top + window.scrollY - tooltipEl.offsetHeight - 10;
        let leftPos = rect.left + window.scrollX;
        if (topPos < 10) topPos = rect.bottom + window.scrollY + 10;
        if (leftPos + tooltipEl.offsetWidth > window.innerWidth) {
            leftPos = window.innerWidth - tooltipEl.offsetWidth - 20;
        }
        tooltipEl.style.left = `${leftPos}px`;
        tooltipEl.style.top = `${topPos}px`;
    }, 10);
}

function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.style.pointerEvents = 'none';
    tooltipEl.classList.remove('visible');
}

tooltipEl.addEventListener('click', (e) => e.stopPropagation());

document.addEventListener('mouseover', (e) => {
    if (e.target.classList.contains('detect-word')) {
        showTooltip(e, e.target.getAttribute('data-text'));
    }
});

document.addEventListener('mouseout', (e) => {
    if (e.target.classList.contains('detect-word') && !e.target.classList.contains('active')) {
        hideTooltip();
    }
});

document.addEventListener('click', (e) => {
    if (e.target.closest('#global-tooltip')) return;
    if (e.target.classList.contains('detect-word')) {
        e.stopPropagation(); e.preventDefault();
        e.target.classList.toggle('active');
        if (e.target.classList.contains('active')) {
            showTooltip(e, e.target.getAttribute('data-text'));
        } else {
            hideTooltip();
        }
    } else {
        document.querySelectorAll('.detect-word.active').forEach(el => el.classList.remove('active'));
        hideTooltip();
    }
}, true);

// ==========================================
// PARSING & BADGES
// ==========================================
function parseTranslation(text) {
    if (typeof text !== 'string') return { text, note: null, translit: null };
    const parts = text.split(';;');
    const result = { text: parts[0].trim(), note: null, translit: null };
    for (let i = 1; i < parts.length; i++) {
        const part = parts[i].trim().replace(/\s*:\s*/, ':');
        if (part.startsWith('nt:')) result.note = part.substring(3).trim();
        else if (part.startsWith('tr:')) result.translit = part.substring(3).trim();
    }
    return result;
}

function createBadge(langue) {
    const info = langInfo[langue];
    if (!info) return null;
    const span = document.createElement('span');
    span.className = `flag-badge ${info.class}`;
    span.textContent = info.label;
    return span;
}

function createThemeBadge(theme) {
    const span = document.createElement('span');
    span.className = 'theme-badge';
    span.textContent = theme;
    return span;
}

// ==========================================
// DÉCODAGE & NORMALISATION
// ==========================================
function decodeHtmlEntities(str) {
    if (typeof str !== 'string' || !str.includes('&')) return str;
    const temp = document.createElement('textarea');
    temp.innerHTML = str;
    return temp.value;
}

function normalizeCode(str) {
    return decodeHtmlEntities(str).trim().replace(/\s+/g, ' ');
}

// ==========================================
// RENDU DE LA CARTE
// ==========================================
function renderCard(card) {
    frontText.textContent = decodeHtmlEntities(card.front);
    const isCodeCard = isCodingType(card.type) && !card.isCodingReversed;
    frontText.classList.toggle('code-front', isCodeCard);
    frontText.style.color = isCodeCard ? '#e2e8f0' : '#ffffff';
    frontFlags.innerHTML = '';
    backFlags.innerHTML = '';
    answersContainer.innerHTML = '';
    const frontFace = frontText.closest('.card-face');
    if (frontFace) {
        const oldForms = frontFace.querySelector('#formsInputContainer');
        if (oldForms) oldForms.remove();
    }

    const singleAnswer = isSingleAnswerType(card.type);
    const languesCibles = getTargetLangs(card);

    // Badges de langue au recto
    if (card.type === 'trad' || singleAnswer) {
        const displaySet = new Set(languesCibles);
        getCardLangKeys(card).forEach(l => {
            if (excludedLangs.has(l)) displaySet.add(l);
        });
        const displayLangs = [...displaySet].sort();

        displayLangs.forEach(langue => {
            const badge = createBadge(langue);
            if (!badge) return;
            if (excludedLangs.has(langue)) badge.classList.add('excluded');
            badge.onclick = (e) => { e.stopPropagation(); onBadgeClick(langue); };
            frontFlags.appendChild(badge);
        });
    }

    // Badge de thème au recto (toujours si thème)
    if (card.theme) {
        frontFlags.appendChild(createThemeBadge(card.theme));
    }

    // Badge de thème au verso (toujours si thème)
    if (card.theme) {
        backFlags.appendChild(createThemeBadge(card.theme));
    }

        // Tags pour les cartes forms
    if (card.type.startsWith('forms') && Array.isArray(card.tags)) {
        const langKey = getLangKeyFromType(card.type);
        card.tags.forEach(tag => {
            const span = document.createElement('span');
            span.className = 'theme-badge';
            span.style.marginRight = '4px';
            span.textContent = getTagLabel(tag, langKey);
            frontFlags.appendChild(span);
        });
    }

    // === CAS SPÉCIAL : FORMS ===
    if (card.type.startsWith('forms')) {
        renderFormsInput(card);
        return;
    }

    // === CAS SPÉCIAL : CODING INVERSÉ ===
    if (card.isCodingReversed) {
        renderCodingReversedBack(card);
        return;
    }

    // Badge de thème au verso
    if (card.theme) {
        const themeHeader = document.createElement('div');
        themeHeader.style.cssText = 'display:flex;justify-content:center;margin-bottom:10px;';
        themeHeader.appendChild(createThemeBadge(card.theme));
        answersContainer.appendChild(themeHeader);
    }

    languesCibles.forEach(langue => {
        const textKey = singleAnswer ? 'answer' : langue;
        const parsed = parseTranslation(card[textKey]);
        const row = document.createElement('div');

        // ==========================================
        // CAS 1 : CARTE INVERSÉE
        // ==========================================
        if (card.isReversed) {
            row.style.display = 'flex';
            row.style.flexDirection = 'column';
            row.style.alignItems = 'center';
            row.style.textAlign = 'center';
            row.style.gap = '15px';
            row.style.background = 'transparent';
            row.style.padding = '0';

            const ans1 = document.createElement('div');
            ans1.className = 'answer-row';
            ans1.style.width = '100%';
            ans1.style.justifyContent = 'center';
            ans1.style.fontSize = '1.3rem';
            ans1.style.fontWeight = 'bold';
            ans1.textContent = card.originalText;
            row.appendChild(ans1);

            const ans2 = document.createElement('div');
            ans2.className = 'answer-row';
            ans2.style.width = '100%';
            ans2.style.justifyContent = 'center';
            ans2.style.backgroundColor = 'rgba(255,255,255,0.03)';

            const textDiv = document.createElement('div');
            textDiv.className = 'answer-text';
            textDiv.style.textAlign = 'center';
            textDiv.style.color = '#94a3b8';
            textDiv.innerHTML = highlightText(card.originalTrad.text);

            if (card.originalTrad.translit) {
                const ts = document.createElement('span');
                ts.className = 'answer-translit';
                ts.textContent = `[ ${card.originalTrad.translit} ]`;
                textDiv.appendChild(ts);
            }
            if (card.originalTrad.note) {
                const ns = document.createElement('span');
                ns.className = 'answer-note';
                ns.innerHTML = `Note: ${card.originalTrad.note}`;
                textDiv.appendChild(ns);
            }
            ans2.appendChild(textDiv);
            row.appendChild(ans2);
            row.onclick = (e) => e.stopPropagation();

        } else {
            // ==========================================
            // CAS 2 : CARTE NORMALE
            // ==========================================
            row.className = 'answer-row';

            if (card.type === 'trad' || singleAnswer) {
                const badge = createBadge(langue);
                if (badge) {
                    badge.style.width = '32px';
                    badge.style.height = '24px';
                    badge.style.fontSize = '0.7rem';
                    if (excludedLangs.has(langue)) badge.classList.add('excluded');
                    badge.onclick = (e) => { e.stopPropagation(); onBadgeClick(langue); };
                    row.appendChild(badge);
                }
            }

            let checkbox = null;
            if (card.type === 'trad' && languesCibles.length > 1) {
                checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.onclick = (e) => e.stopPropagation();
                checkbox.addEventListener('change', updateActionButtons);
            }

            const textDiv = document.createElement('div');
            textDiv.className = 'answer-text';
            textDiv.innerHTML = highlightText(parsed.text);

            if (parsed.translit) {
                const ts = document.createElement('span');
                ts.className = 'answer-translit';
                ts.textContent = `[ ${parsed.translit} ]`;
                textDiv.appendChild(ts);
            }
            if (parsed.note) {
                const ns = document.createElement('span');
                ns.className = 'answer-note';
                ns.innerHTML = `Note: ${parsed.note}`;
                textDiv.appendChild(ns);
            }

            if (checkbox) row.appendChild(checkbox);
            row.appendChild(textDiv);

            row.onclick = (e) => {
                if (e.target.classList.contains('detect-word')) return;
                e.stopPropagation();
                document.querySelectorAll('.detect-word.active').forEach(el => el.classList.remove('active'));
                hideTooltip();
                if (checkbox && e.target !== checkbox) {
                    checkbox.checked = !checkbox.checked;
                    checkbox.dispatchEvent(new Event('change'));
                }
            };
        }
        answersContainer.appendChild(row);
    });
}

function renderFormsInput(card) {
    const frontFace = frontText.closest('.card-face');
    if (!frontFace) return;
    const old = frontFace.querySelector('#formsInputContainer');
    if (old) old.remove();

    const container = document.createElement('div');
    container.id = 'formsInputContainer';

    const row = document.createElement('div');
    row.className = 'answer-row forms-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'forms-input';
    input.placeholder = 'Type the form...';
    input.spellcheck = false;
    input.autocomplete = 'off';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'forms-check';
    btn.textContent = '✓';

    row.appendChild(input);
    row.appendChild(btn);

    const feedback = document.createElement('div');
    feedback.className = 'forms-feedback';

    const doCheck = () => {
        const userVal = normalizeCode(input.value).toLowerCase();
        const correctVal = normalizeCode(card.answer || '').toLowerCase();
        if (!userVal) return;

        feedback.classList.remove('ok', 'ko', 'is-visible');
        if (userVal === correctVal) {
            feedback.classList.add('ok', 'is-visible');
            feedback.textContent = '✓ Correct';
            formsCheckResult = 'correct';
        } else {
            feedback.classList.add('ko', 'is-visible');
            feedback.textContent = '✕ ' + (card.answer || '');
            formsCheckResult = 'wrong';
        }
        setButtons('checked');
    };

    btn.addEventListener('click', (e) => { e.stopPropagation(); doCheck(); });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); doCheck(); }
    });
    row.addEventListener('click', (e) => e.stopPropagation());

    container.appendChild(row);
    container.appendChild(feedback);
    frontFace.appendChild(container);
}
// ==========================================
// CODING INVERSÉ (verso)
// ==========================================
function renderCodingReversedBack(card) {
    if (card.theme) {
        const themeHeader = document.createElement('div');
        themeHeader.style.cssText = 'display:flex;justify-content:center;margin-bottom:10px;';
        themeHeader.appendChild(createThemeBadge(card.theme));
        answersContainer.appendChild(themeHeader);
    }

    // Révélation directe (clic ✕ sans flip)
    if (uiState === 'revealed') {
        const container = document.createElement('div');
        container.className = 'coding-reverse';

        const lab = document.createElement('div');
        lab.className = 'coding-correct-answer';
        lab.textContent = 'Correct answer:';

        const pre = document.createElement('pre');
        pre.className = 'coding-code-block';
        pre.textContent = decodeHtmlEntities(card.originalCode);

        container.appendChild(lab);
        container.appendChild(pre);
        container.addEventListener('click', (e) => e.stopPropagation());
        answersContainer.appendChild(container);
        return;
    }

    // Cas normal : champ de saisie
    const container = document.createElement('div');
    container.className = 'coding-reverse';

    const label = document.createElement('div');
    label.className = 'coding-reverse-label';
    label.textContent = 'Write the code:';

    const textarea = document.createElement('textarea');
    textarea.className = 'coding-reverse-input';
    textarea.placeholder = 'Type the code...';
    textarea.rows = 3;
    textarea.spellcheck = false;

    const btn = document.createElement('button');
    btn.className = 'coding-reverse-validate';
    btn.type = 'button';
    btn.textContent = 'Check';

    const result = document.createElement('div');
    result.className = 'coding-reverse-result';

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const userVal = normalizeCode(textarea.value);
        const correctVal = normalizeCode(card.originalCode);

        result.innerHTML = '';
        if (userVal === correctVal) {
            const ok = document.createElement('div');
            ok.className = 'coding-correct';
            ok.textContent = '✓ Correct!';
            result.appendChild(ok);
            formsCheckResult = 'correct';
        } else {
            const ko = document.createElement('div');
            ko.className = 'coding-wrong';
            ko.textContent = '✕ Incorrect';

            const lab = document.createElement('div');
            lab.className = 'coding-correct-answer';
            lab.textContent = 'Correct answer:';

            const pre = document.createElement('pre');
            pre.className = 'coding-code-block';
            pre.textContent = decodeHtmlEntities(card.originalCode);

            result.appendChild(ko);
            result.appendChild(lab);
            result.appendChild(pre);
            formsCheckResult = 'wrong';
        }
        result.classList.add('is-visible');
        setButtons('checked');
    });

    container.appendChild(label);
    container.appendChild(textarea);
    container.appendChild(btn);
    container.appendChild(result);

    container.addEventListener('click', (e) => e.stopPropagation());
    answersContainer.appendChild(container);
}

// ==========================================
// BOUTONS & FLIP
// ==========================================
function setButtons(state) {
    uiState = state;
    btnTrue.style.display = (state === 'question') ? 'flex' : 'none';
    btnFalse.style.display = (state === 'question') ? 'flex' : 'none';
    btnValidate.style.display = (state === 'revealed' || state === 'checked') ? 'flex' : 'none';
    btnRestart.style.display = (state === 'done') ? 'flex' : 'none';
}

function updateActionButtons() {
    if (!currentCard || currentCard.type !== 'trad' || currentCard.isReversed) return;
    const checkboxes = answersContainer.querySelectorAll('input[type="checkbox"]');
    if (checkboxes.length <= 1) return;

    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    setButtons(checkedCount > 0 ? 'checked' : 'question');
}

function revealFormsAnswer() {
    const feedback = document.querySelector('#formsInputContainer .forms-feedback');
    if (!feedback) return;
    feedback.classList.remove('ok', 'ko', 'is-visible');
    feedback.classList.add('ko', 'is-visible');
    feedback.textContent = '✕ ' + (currentCard.answer || '');
}

function flipCard() {
    if (isAnimating) return;
    if (currentCard && currentCard.type && currentCard.type.startsWith('forms')) return;
    document.querySelectorAll('.detect-word.active').forEach(el => el.classList.remove('active'));
    hideTooltip();
    cardInner.classList.toggle('is-flipped');
}

console.log("ui.js > v3");
