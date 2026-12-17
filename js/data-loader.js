// ==========================================
// CHARGEMENT DES FICHIERS DE DONNÉES
// ==========================================
function loadDataFiles() {
    return new Promise((resolve, reject) => {
        const files = DATA_FILES || [];
        if (files.length === 0) { resolve(); return; }

        let loaded = 0;
        files.forEach(file => {
            const script = document.createElement('script');
            script.src = file;
            script.async = false; // préserve l'ordre
            script.onload = () => {
                loaded++;
                if (loaded === files.length) resolve();
            };
            script.onerror = () => reject(new Error(`Impossible de charger ${file}`));
            document.head.appendChild(script);
        });
    });
}

// ==========================================
// UTILITAIRES DE DATES
// ==========================================
function parseDate(str) {
    if (!str || str === "???") return new Date();
    const [d, m, y] = str.split('/');
    return new Date(y, m - 1, d);
}

function formatDate(timestamp) {
    const d = new Date(timestamp);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// ==========================================
// NORMALISATION DES DECKS -> allCards
// ==========================================
function processDeckData() {
    allCards = [];
    const deckData = window.deckData || [];
    deckData.forEach(deck => {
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
