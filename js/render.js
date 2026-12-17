// ==========================================
// PARSING DES TRADUCTIONS (format "texte ;; nt: note ;; tr: translit")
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

// ==========================================
// BADGES DE LANGUE
// ==========================================
function createBadge(langue) {
    const info = langInfo[langue];
    if (!info) return null;
    const span = document.createElement('span');
    span.className = `flag-badge ${info.class}`;
    span.textContent = info.label;
    return span;
}

// ==========================================
// AFFICHAGE DE LA CARTE COURANTE
// ==========================================
function renderCard(card) {
    frontText.textContent = card.front;
    frontText.style.color = "#ffffff";
    frontFlags.innerHTML = '';
    answersContainer.innerHTML = '';

    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);
    const singleAnswer = isSingleAnswerType(card.type);
    const langKey = singleAnswer ? getLangKeyFromType(card.type) : null;
    const languesCibles = getTargetLangs(card, selectedLangs);

    // Badges au recto
    if (!card.isReversed && (card.type === 'trad' || singleAnswer)) {
        languesCibles.forEach(langue => {
            const badge = createBadge(langue);
            if (badge) frontFlags.appendChild(badge);
        });
        if (card.type.startsWith('def') && card.theme) {
            const themeBadge = document.createElement('span');
            themeBadge.className = 'theme-badge';
            themeBadge.textContent = card.theme;
            frontFlags.appendChild(themeBadge);
        }
    }

    languesCibles.forEach(langue => {
        const textKey = singleAnswer ? 'answer' : langue;
        const parsed = parseTranslation(card[textKey]);
        const row = document.createElement('div');

        // CAS 1 : carte inversée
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
                ns.textContent = `Note: ${card.originalTrad.note}`;
                textDiv.appendChild(ns);
            }
            ans2.appendChild(textDiv);
            row.appendChild(ans2);
            row.onclick = (e) => e.stopPropagation();

        } else {
            // CAS 2 : carte normale
            row.className = 'answer-row';

            if (card.type === 'trad' || singleAnswer) {
                const badge = createBadge(langue);
                if (badge) {
                    badge.style.width = '32px';
                    badge.style.height = '24px';
                    badge.style.fontSize = '0.7rem';
                    row.appendChild(badge);
                }
            }
            if (card.type.startsWith('def') && card.theme) {
                const themeBadge = document.createElement('span');
                themeBadge.className = 'theme-badge';
                themeBadge.textContent = card.theme;
                row.appendChild(themeBadge);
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
                ns.textContent = `Note: ${parsed.note}`;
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
