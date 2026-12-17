// ==========================================
// DICTIONNAIRE DE VOCABULAIRE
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

        vocabDictionary.push({
            word: card.front, definition, note, translit,
            detect: detectList, detectAll: detectAllList, detectOff: detectOffList
        });
    });
}

function findWordInfo(word) {
    const results = [];
    vocabDictionary.forEach(vocab => {
        if (vocab.detectOff.some(offWord => offWord === word)) return;
        const isExact = vocab.detect.includes(word);
        const isAll = vocab.detectAll.some(allWord => word.includes(allWord));
        if (isExact || isAll) results.push(vocab);
    });
    return results;
}

// ==========================================
// SURLIGNAGE DES MOTS-CLÉS
// ==========================================
function highlightText(html) {
    if (vocabDictionary.length === 0) return html;
    const div = document.createElement('div');
    div.innerHTML = html;

    let detectTerms = [], detectAllTerms = [], offTerms = [];
    vocabDictionary.forEach(vocab => {
        detectTerms = detectTerms.concat(vocab.detect);
        detectAllTerms = detectAllTerms.concat(vocab.detectAll);
        offTerms = offTerms.concat(vocab.detectOff);
    });
    detectTerms = [...new Set(detectTerms.filter(t => t))];
    detectAllTerms = [...new Set(detectAllTerms.filter(t => t))];
    offTerms = [...new Set(offTerms.filter(t => t))];

    if (detectTerms.length === 0 && detectAllTerms.length === 0) return html;

    const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
    const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null, false);
    let node; const nodesToReplace = [];
    while (node = walker.nextNode()) nodesToReplace.push(node);

    nodesToReplace.forEach(textNode => {
        const text = textNode.nodeValue;
        const segments = segmenter.segment(text);
        const fragment = document.createDocumentFragment();
        let hasMatch = false;

        for (const { segment } of segments) {
            const word = segment;
            const isExact = detectTerms.includes(word);
            const isAll = detectAllTerms.some(term => word.includes(term));

            if (isExact || isAll) {
                let isOff = false;
                if (!isExact) {
                    for (const offWord of offTerms) {
                        if (word.includes(offWord)) { isOff = true; break; }
                    }
                }
                if (!isOff) {
                    const span = document.createElement('span');
                    span.className = 'detect-word';
                    span.setAttribute('data-text', word);
                    span.textContent = word;
                    fragment.appendChild(span);
                    hasMatch = true;
                    continue;
                }
            }
            fragment.appendChild(document.createTextNode(word));
        }
        if (hasMatch) textNode.parentNode.replaceChild(fragment, textNode);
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

// ==========================================
// ÉVÉNEMENTS GLOBAUX (tooltip)
// ==========================================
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
