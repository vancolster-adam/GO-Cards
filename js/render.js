// =========================================
// RENDU DE LA CARTE
// =========================================
function renderCard(card) {
    frontText.textContent = card.front;
    frontText.style.color = "#ffffff";
    frontFlags.innerHTML = '';
    answersContainer.innerHTML = '';

    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);
    const handler = getCardType(card);
    if (!handler) return;

    const languesCibles = handler.getTargetLangs(card, selectedLangs);
    const isSingleAnswer = handler.isSingleAnswer;

    // Badges au recto (trad non inversé, ou single-answer non inversé)
    if (!card.isReversed && (card.type === 'trad' || isSingleAnswer)) {
        languesCibles.forEach(langue => {
            const badge = createBadge(langue);
            if (badge) frontFlags.appendChild(badge);
        });
        if (card.theme) frontFlags.appendChild(createThemeBadge(card.theme));
    }

    languesCibles.forEach(langue => {
        const textKey = isSingleAnswer ? 'answer' : langue;
        const parsed = parseTranslation(card[textKey]);
        const row = document.createElement('div');

        // ---- CAS 1 : carte inversée ----
        if (card.isReversed) {
            row.style.cssText = 'display:flex;flex-direction:column;align-items:center;text-align:center;gap:15px;background:transparent;padding:0';

            const ans1 = document.createElement('div');
            ans1.className = 'answer-row';
            ans1.style.cssText = 'width:100%;justify-content:center;font-size:1.3rem;font-weight:bold';
            ans1.textContent = card.originalText;
            row.appendChild(ans1);

            const ans2 = document.createElement('div');
            ans2.className = 'answer-row';
            ans2.style.cssText = 'width:100%;justify-content:center;background-color:rgba(255,255,255,0.03)';

            const textDiv = document.createElement('div');
            textDiv.className = 'answer-text';
            textDiv.style.cssText = 'text-align:center;color:#94a3b8';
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
        }
        // ---- CAS 2 : carte normale ----
        else {
            row.className = 'answer-row';

            // Badge langue
            if (card.type === 'trad' || isSingleAnswer) {
                const badge = createBadge(langue);
                if (badge) {
                    badge.style.cssText = 'width:32px;height:24px;font-size:0.7rem';
                    row.appendChild(badge);
                }
            }
            // Badge thème
            if (card.theme) row.appendChild(createThemeBadge(card.theme));

            // Checkbox (seulement trad multi-langues)
            let checkbox = null;
            if (handler.usesCheckbox(card, languesCibles)) {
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

function resetActionButtons() {
    btnTrue.style.display = 'flex';
    btnFalse.style.display = 'flex';
    btnValidate.style.display = 'none';
    btnRestart.style.display = 'none';
}

function updateActionButtons() {
    if (!currentCard) return;
    const handler = getCardType(currentCard);
    if (!handler || !handler.usesCheckbox) return;
    const selectedLangs = Array.from(document.querySelectorAll('.lang-filter:checked')).map(cb => cb.value);
    const languesCibles = handler.getTargetLangs(currentCard, selectedLangs);
    if (!handler.usesCheckbox(currentCard, languesCibles)) return;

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
