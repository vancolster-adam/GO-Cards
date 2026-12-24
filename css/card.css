/* =========================================
   ZONE PRINCIPALE
   ========================================= */
.main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 30px;
    padding: 0 20px;
}

.card-container {
    width: 100%;
    max-width: 900px;
    height: 55vh;
    perspective: 1500px;
}

.card { background-color: transparent; width: 100%; height: 100%; cursor: pointer; }

.card-inner {
    position: relative;
    width: 100%; height: 100%;
    text-align: center;
    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    transform-style: preserve-3d;
}

.card-inner.is-flipped { transform: rotateY(180deg); }

.card-face {
    position: absolute;
    width: 100%; height: 100%;
    backface-visibility: hidden;
    background-color: var(--bg-card);
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 40px;
    box-shadow: var(--shadow-card);
}

.card-back {
    transform: rotateY(180deg);
    justify-content: flex-start;
    overflow: hidden;
    padding: 0;
}

.card-back-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 40px;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.card-back-scroll::-webkit-scrollbar { width: 8px; }
.card-back-scroll::-webkit-scrollbar-track { background: transparent; }
.card-back-scroll::-webkit-scrollbar-thumb { background: var(--border-default); border-radius: 10px; }

.card-back .badges-container {
    position: static;
    left: auto; bottom: auto;
    flex-shrink: 0;
    padding: 0 0 20px;
}
.card-back .badges-container:empty { display: none; }

.hint-btn {
    position: absolute;
    top: 20px; left: 20px;
    background: none; border: none;
    color: var(--text-muted);
    font-size: 1rem;
    cursor: pointer;
    transition: color 0.2s;
}
.hint-btn:hover { color: var(--text-primary); }

.question-text {
    font-size: 2.5rem;
    font-weight: 500;
    margin-bottom: 20px;
    line-height: 1.4;
}

/* =========================================
   RÉPONSES
   ========================================= */
.answers-container {
    width: 100%;
    max-width: 600px;
    display: flex;
    flex-direction: column;
    gap: 15px;
    text-align: left;
    margin: auto 0;
    flex-shrink: 0;
}

.answer-row {
    display: flex;
    align-items: center;
    gap: 15px;
    background: var(--bg-transparent-light);
    padding: 15px 20px;
    border-radius: 12px;
    transition: background 0.2s;
}
.answer-row:hover { background: var(--bg-transparent-hover); }

.answer-row input[type="checkbox"] {
    width: 22px; height: 22px;
    cursor: pointer;
    accent-color: var(--accent-success);
}

.answer-text { font-size: 1.2rem; flex: 1; line-height: 1.5; }

.answer-translit {
    display: block;
    font-size: 0.95rem;
    color: var(--accent-info);
    margin-top: 4px;
    font-weight: 500;
}

.answer-note {
    font-size: 0.85rem;
    color: var(--text-subtle);
    font-style: italic;
    display: block;
    margin-top: 5px;
}

/* =========================================
   BADGES (langue + thème)
   ========================================= */
.badges-container {
    display: flex;
    gap: 10px;
    position: absolute;
    bottom: 40px;
}

.flag-badge {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 40px; height: 30px;
    border-radius: 6px;
    font-weight: 700;
    font-size: 0.85rem;
    color: var(--badge-text);
    text-transform: uppercase;
    box-shadow: var(--shadow-badge);
    letter-spacing: 1px;
}

.badge-it { background-color: var(--badge-it); }
.badge-es { background-color: var(--badge-es); }
.badge-sv { background-color: var(--badge-sv); }
.badge-ja { background-color: var(--badge-ja); }
.badge-zh { background-color: var(--badge-zh); }
.badge-he { background-color: var(--badge-he); }
.badge-ar { background-color: var(--badge-ar); }
.badge-pt { background-color: var(--badge-pt); }
.badge-ru { background-color: var(--badge-ru); }
.badge-el { background-color: var(--badge-el); }
.badge-en { background-color: var(--badge-en); }
.badge-fr { background-color: var(--badge-fr); }
.badge-js   { background-color: var(--badge-js);  color: var(--badge-js-text); }
.badge-css  { background-color: var(--badge-css); }
.badge-html { background-color: var(--badge-html); }

.theme-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: 12px;
    background-color: var(--theme-bg);
    color: var(--accent-theme-text);
    border: 1px solid var(--accent-theme-border);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

/* =========================================
   SURLIGNAGE + TOOLTIP
   ========================================= */
.detect-word {
    background-color: var(--warning-bg);
    border-bottom: 2px dashed var(--accent-yellow);
    cursor: pointer;
    transition: all 0.2s;
    border-radius: 4px;
    padding: 0 2px;
}

.detect-word:hover, .detect-word.active {
    background-color: var(--primary-bg-highlight);
    border-bottom-color: var(--accent-primary);
    color: var(--text-primary);
}

#global-tooltip {
    position: absolute;
    background-color: var(--bg-surface);
    border: 1px solid var(--border-default);
    color: var(--text-bright);
    padding: 12px 16px;
    border-radius: 8px;
    font-size: 0.9rem;
    box-shadow: var(--shadow-tooltip);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s, transform 0.2s;
    transform: translateY(10px);
    z-index: 1000;
    max-width: 300px;
    line-height: 1.5;
}

#global-tooltip.visible {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
}

.tooltip-item {
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-default);
}
.tooltip-item:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
.tooltip-word { font-weight: bold; color: var(--accent-cyan); }
.tooltip-translit { font-size: 0.8rem; color: var(--text-subtle); margin-left: 5px; }
.tooltip-def { color: var(--text-secondary); margin-top: 4px; }
.tooltip-note { font-size: 0.8rem; color: var(--accent-amber); font-style: italic; margin-top: 4px; display: block; }

/* =========================================
   CARTES CODE (type cd-*)
   ========================================= */
.question-text.code-front {
    font-family: 'Consolas', 'Monaco', 'Menlo', 'SF Mono', 'Courier New', monospace;
    font-size: 1.5rem;
    font-weight: 500;
    line-height: 1.5;
    letter-spacing: 0.6px;
    text-align: left;
    white-space: pre-wrap;
    word-break: break-word;
    background: var(--bg-code);
    border: 1px solid var(--border-default);
    border-radius: 10px;
    padding: 16px 22px;
    max-width: 90%;
    max-height: 70%;
    overflow: auto;
}

/* =========================================
   CODING INVERSÉ
   ========================================= */
.coding-reverse {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    text-align: left;
}

.coding-reverse-label { color: var(--text-subtle); font-size: 0.95rem; }

.coding-reverse-input {
    width: 100%;
    min-height: 80px;
    background: var(--bg-code);
    border: 1px solid var(--border-default);
    border-radius: 10px;
    padding: 12px 14px;
    color: var(--text-secondary);
    font-family: 'Consolas', 'Monaco', 'Menlo', 'SF Mono', 'Courier New', monospace;
    font-size: 1.05rem;
    line-height: 1.5;
    resize: vertical;
    outline: none;
}
.coding-reverse-input:focus { border-color: var(--accent-primary); }

.coding-reverse-validate {
    align-self: flex-end;
    padding: 8px 22px;
    border-radius: 20px;
    border: 2px solid var(--accent-primary);
    background: var(--primary-bg);
    color: var(--accent-primary);
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}
.coding-reverse-validate:hover { background: var(--primary-bg-hover); }

.coding-reverse-result { display: none; }
.coding-reverse-result.is-visible { display: block; }

.coding-correct { color: var(--accent-success); font-weight: 600; font-size: 1rem; }
.coding-wrong   { color: var(--accent-danger);  font-weight: 600; font-size: 1rem; margin-bottom: 6px; }
.coding-correct-answer { color: var(--text-subtle); font-size: 0.85rem; margin-bottom: 4px; }

.coding-code-block {
    background: var(--bg-code);
    border: 1px solid var(--border-default);
    border-radius: 8px;
    padding: 10px 14px;
    font-family: 'Consolas', 'Monaco', 'Menlo', 'SF Mono', 'Courier New', monospace;
    font-size: 1rem;
    line-height: 1.5;
    color: var(--text-secondary);
    white-space: pre-wrap;
    word-break: break-word;
    margin: 0;
}

/* Zone de saisie au recto des cartes forms */
#formsInputContainer .coding-reverse-input {
    min-height: 46px;
    font-size: 1.1rem;
    text-align: center;
}

/* =========================================
   FORMES : input inline
   ========================================= */
#formsInputContainer {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    margin-top: 18px;
}

.forms-row {
    width: 100%;
    max-width: 420px;
    padding: 10px 14px;
    gap: 10px;
}

.forms-input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-size: 1.15rem;
    font-family: inherit;
    text-align: center;
    padding: 4px 6px;
}
.forms-input::placeholder { color: var(--text-disabled); font-size: 0.95rem; }

.forms-check {
    width: 34px; height: 34px;
    border-radius: 50%;
    border: 2px solid var(--accent-primary);
    background: var(--primary-bg);
    color: var(--accent-primary);
    font-size: 1rem;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.2s;
}
.forms-check:hover { background: var(--primary-bg-hover); }

.forms-feedback {
    font-size: 0.85rem;
    min-height: 1.1em;
    opacity: 0;
    transition: opacity 0.2s;
    text-align: center;
}
.forms-feedback.is-visible { opacity: 1; }
.forms-feedback.ok { color: var(--accent-success); }
.forms-feedback.ko { color: var(--accent-danger); }
