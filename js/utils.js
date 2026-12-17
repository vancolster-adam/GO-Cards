// =========================================
// HELPERS PURS
// =========================================
function parseDate(str) {
    if (!str || str === "???") return new Date();
    const [d, m, y] = str.split('/');
    return new Date(y, m - 1, d);
}

function formatDate(timestamp) {
    const d = new Date(timestamp);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function parseTranslation(text) {
    if (typeof text !== 'string') return { text: text, note: null, translit: null };
    const parts = text.split(';;');
    let result = { text: parts[0].trim(), note: null, translit: null };
    for (let i = 1; i < parts.length; i++) {
        let part = parts[i].trim().replace(/\s*:\s*/, ':');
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

function processDeckData() {
    allCards = [];
    (window.deckData || []).forEach(deck => {
        const deckDate = (deck.defaultDate && deck.defaultDate !== "???")
            ? deck.defaultDate
            : formatDate(Date.now());
        if (deck.cards && Array.isArray(deck.cards)) {
            deck.cards.forEach(card => {
                allCards.push({
                    ...card,
                    date: card.date || deckDate,
                    deckId: deck.id,
                    deckName: deck.name
                });
            });
        }
    });
}
