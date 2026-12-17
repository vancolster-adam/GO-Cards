// =========================================
// Liste des fichiers de données à charger.
// Chaque fichier data/*.js doit faire :
//   window.deckData.push({ id: '...', ... });
// (et non pas "const deckData = [...]" car plusieurs fichiers
//  partageraient la même variable).
// =========================================

const DATA_FILES = [
    // Ajoute tes fichiers ici, ex :
    // 'data/deck-1.js',
    // 'data/deck-2.js',
];

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Échec de chargement : ${src}`));
        document.head.appendChild(script);
    });
}

async function loadAllDataFiles() {
    for (const src of DATA_FILES) {
        await loadScript(src);
    }
}
