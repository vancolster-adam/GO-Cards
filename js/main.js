// ==========================================
// INITIALISATION
// ==========================================
async function initApp() {
    try {
        await loadDataFiles();
        window.deckData = window.DECK_DATA || [];
        if (!window.deckData || window.deckData.length === 0) {
            throw new Error("Aucun deck trouvé");
        }

        processDeckData();
        updateFilterCounts();
        initTimeline();
        updateToggleVisibility();
        attachFilterListeners();
    } catch (error) {
        frontText.textContent = "Erreur !";
        frontText.style.color = "#ef4444";
        console.error(error);
    }
}

// ==========================================
// LISTENERS DE FILTRES
// (après création des pills par buildFooter + updateFilterCounts)
// ==========================================
function attachFilterListeners() {
    document.querySelectorAll('.type-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateActiveDeck();
            updateToggleVisibility();
        });
    });
    document.querySelectorAll('.lang-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateCounters();
            updateSession();
        });
    });
    // Les .theme-filter sont attachés dans updateFilterCounts()
    // (pills recréées à chaque appel).
}

// ==========================================
// BOUTONS
// ==========================================
btnTrue.onclick = () => handleAnswer('all_true');
btnFalse.onclick = () => handleAnswer('all_false');
btnValidate.onclick = () => handleAnswer('mixed');
btnRestart.onclick = () => initSession();

reverseToggle.addEventListener('change', () => initSession());

// ==========================================
// CLAVIER
// ==========================================
document.addEventListener('keydown', (e) => {
    if ([' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
    }
    if (e.key === ' ') flipCard();
    if (e.key === 'ArrowDown') {
        if (!cardInner.classList.contains('is-flipped')) cardInner.classList.add('is-flipped');
    }
    if (e.key === 'ArrowUp') {
        if (cardInner.classList.contains('is-flipped')) cardInner.classList.remove('is-flipped');
    }
    if (e.key === 'Enter') {
        if (btnRestart.style.display === 'flex') btnRestart.click();
        else if (btnTrue.style.display !== 'none') btnTrue.click();
    }
    if (e.key === 'ArrowRight') {
        if (btnValidate.style.display === 'flex') btnValidate.click();
        else if (btnRestart.style.display === 'flex') btnRestart.click();
        else if (btnTrue.style.display !== 'none') btnTrue.click();
    }
    if (e.key === 'ArrowLeft') {
        if (btnFalse.style.display !== 'none') btnFalse.click();
    }
});

// ==========================================
// DÉMARRAGE
// ==========================================
initApp();


console.log("main.js > v1");
