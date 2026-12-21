// ==========================================
// VOCABULAIRE & TOOLTIP
// ==========================================
function buildVocabulary() {
    vocabDictionary = [];
    allCards.filter(c => c.type.startsWith('voc')).forEach(card => {
        let detectList = [], detectAllList = [], detectOffList = [];
        if (card.detect) detectList = card.detect.split(',').map(w => w.trim()).filter(w => w);
        if (card['detect-all']) detectAllList = card['detect-all'].split(',').map(w => w.trim()).filter(w => w);
        if (card['detect-off']) detectOffList = card['detect-off'].split(',').map(w => w.trim()).filter(w => w);

        let definition = "Pas de définition", note = null, translit = null;
        if (card.answer) {
            const parsed = parseTranslation(card.answer);
            definition = parsed.text; note = parsed.note; translit = parsed.translit;
        }

        const { langKey } = parseCardType(card.type);

        vocabDictionary.push({
            word: card.front, definition, note, translit,
            detect: detectList, detectAll: detectAllList, detectOff: detectOffList,
            lang: langKey
        });
    });
}

function findWordInfo(word) {
    const lowerWord = word.toLowerCase();
    const results = [];
    vocabDictionary.forEach(vocab => {
        if (vocab.detectOff.some(offWord => offWord.toLowerCase() === lowerWord)) return;
        const isExact = vocab.detect.some(d => d.toLowerCase() === lowerWord);
        const isAll = vocab.detectAll.some(allWord => lowerWord.includes(allWord.toLowerCase()));
        if (isExact || isAll) results.push(vocab);
    });
    return results;
}

// ==========================================
// DÉTECTION DE MOTS-CLÉS (v2)
// ==========================================

// Langues CJK : matching par sous-chaîne pure (pas de frontière de mot)
const CJK_LANGS = new Set(['ja', 'zh']);

// Séparateurs pour les langues à espaces (non-CJK)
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

// Trouve toutes les occurrences de `term` dans `text` (insensible à la casse).
// - requireBoundary=true  : mode "mot" (frontières obligatoires)
// - requireBoundary=false : mode sous-chaîne pure
// - CJK : frontière jamais vérifiée
function findTermOccurrences(text, term, lang, requireBoundary) {
    if (!term) return [];
    const lowerText = text.toLowerCase();
    const lowerTerm = term.toLowerCase();
    const checkBoundary = requireBoundary && !isCjkLang(lang);

    // Bornes "mot" du terme (ignore les séparateurs en début/fin du terme)
    let firstNonSep = 0;
    while (firstNonSep < term.length && isSeparatorChar(term[firstNonSep])) firstNonSep++;
    let lastNonSep = term.length - 1;
    while (lastNonSep >= 0 && isSeparatorChar(term[lastNonSep])) lastNonSep--;
    if (firstNonSep > lastNonSep) return [];

    const results = [];
    let idx = 0;
    while ((idx = lowerText.indexOf(lowerTerm, idx)) !== -1) {
        const start = idx;
        const end = idx + term.length;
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
        if (valid) results.push({ start, end });
        idx += 1;
    }
    return results;
}

// Collecte tous les matches valides dans un texte.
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
        const isCjk = isCjkLang(vocab.lang);
        vocab.detect.forEach(term => {
            findTermOccurrences(text, term, vocab.lang, true)
                .forEach(o => matches.push({ ...o, source: 'detect' }));
        });
        // detect-all : ignoré pour CJK, sous-chaîne pure pour non-CJK
        if (!isCjk) {
            vocab.detectAll.forEach(term => {
                findTermOccurrences(text, term, vocab.lang, false)
                    .forEach(o => matches.push({ ...o, source: 'detect-all' }));
            });
        }
    });

    const filtered = matches.filter(m =>
        !offOccurrences.some(off => m.start < off.end && m.end > off.start)
    );

    filtered.sort((a, b) => {
        const lenDiff = (b.end - b.start) - (a.end - a.start);
        if (lenDiff !== 0) return lenDiff;
        if (a.source !== b.source) return a.source === 'detect' ? -1 : 1;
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
// DÉCODAGE DES ENTITÉS HTML (pour textContent)
// ==========================================
function decodeHtmlEntities(str) {
    if (typeof str !== 'string' || !str.includes('&')) return str;
    const temp = document.createElement('textarea');
    temp.innerHTML = str;
    return temp.value;
}

// Normalise pour comparaison tolérante aux espaces
function normalizeCode(str) {
    return decodeHtmlEntities(str).trim().replace(/\s+/g, ' ');
}

// ==========================================
// RENDU DE LA CARTE
// ==========================================
function renderCard(card) {
    // Recto : texte (avec décodage des entités HTML)
    pendingFalseReveal = false;
    frontText.textContent = decodeHtmlEntities(card.front);
    const isCodeCard = isCodingType(card.type) && !card.isCodingReversed;
    frontText.classList.toggle('code-front', isCodeCard);
    frontText.style.color = isCodeCard ? '#e2e8f0' : '#ffffff';
    frontFlags.innerHTML = '';
    answersContainer.innerHTML = '';
    pendingFalseReveal = false;

    const singleAnswer = isSingleAnswerType(card.type);
    const languesCibles = getTargetLangs(card);

    // Badges de langue au recto (affichés aussi en mode inversé)
    if (card.type === 'trad' || singleAnswer) {
        const displaySet = new Set(languesCibles);
        // Ajoute les langues exclues présentes sur la carte (pour pouvoir recliquer)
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

    // Badge de thème au recto (cartes non inversées uniquement)
    if (!card.isReversed && card.theme) {
        frontFlags.appendChild(createThemeBadge(card.theme));
    }

    // === CAS SPÉCIAL : CODING INVERSÉ ===
    if (card.isCodingReversed) {
        renderCodingReversedBack(card);
        return;
    }

    // Badge de thème au verso — une seule fois, centré au-dessus des réponses
    if (card.theme) {
        const themeHeader = document.createElement('div');
        themeHeader.style.cssText = 'display:flex;justify-content:center;margin-bottom:5px;';
        themeHeader.appendChild(createThemeBadge(card.theme));
        answersContainer.appendChild(themeHeader);
    }

    languesCibles.forEach(langue => {
        const textKey = singleAnswer ? 'answer' : langue;
        const parsed = parseTranslation(card[textKey]);
        const row = document.createElement('div');

        // ==========================================
        // CAS 1 : CARTE INVERSÉE (trad / voc uniquement)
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

// ==========================================
// BOUTONS & FLIP
// ==========================================

function renderCodingReversedBack(card) {
    // Badge de thème en haut du verso
    if (card.theme) {
        const themeHeader = document.createElement('div');
        themeHeader.style.cssText = 'display:flex;justify-content:center;margin-bottom:10px;';
        themeHeader.appendChild(createThemeBadge(card.theme));
        answersContainer.appendChild(themeHeader);
    }

    // === RÉVÉLATION DIRECTE : clic ✕ sans avoir retourné la carte ===
    // L'utilisateur a indiqué ne pas savoir : on n'affiche pas le champ de saisie,
    // on lui montre directement le code attendu.
    if (codingRevealAnswer) {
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

    // === CAS NORMAL : champ de saisie + bouton Check ===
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
        }
        result.classList.add('is-visible');
    });

    container.appendChild(label);
    container.appendChild(textarea);
    container.appendChild(btn);
    container.appendChild(result);

    // Empêche le clic sur l'UI de retourner la carte
    container.addEventListener('click', (e) => e.stopPropagation());

    answersContainer.appendChild(container);
}

function resetActionButtons() {
    btnTrue.style.display = 'flex';
    btnFalse.style.display = 'flex';
    btnValidate.style.display = 'none';
    btnRestart.style.display = 'none';
}

function updateActionButtons() {
    if (!currentCard || currentCard.type !== 'trad' || currentCard.isReversed) return;
    const checkboxes = answersContainer.querySelectorAll('input[type="checkbox"]');
    if (checkboxes.length <= 1) return;

    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    if (checkedCount > 0) {
        btnTrue.style.display = 'none';
        btnFalse.style.display = 'none';
        btnValidate.style.display = 'flex';
    } else {
        resetActionButtons();
    }
}

function flipCard() {
    if (isAnimating) return;
    document.querySelectorAll('.detect-word.active').forEach(el => el.classList.remove('active'));
    hideTooltip();
    cardInner.classList.toggle('is-flipped');
}

console.log("ui.js > v10");
