// ==========================================
// INITIALISATION DE L'APPLICATION
// ==========================================
async function initApp() {
    try {
        // 1. Charge les fichiers data listés dans list.js
        await loadDataFiles();
        window.deckData = window.DECK_DATA || [];
        if (!window.deckData || window.deckData.length === 0) {
            throw new Error("Aucun deck trouvé");
        }

        // 2. Normalise les decks -> allCards
        processDeckData();

        // 3. Met à jour les compteurs de filtres (les pills existent
        //    déjà grâce à footer-builder.js) + génère les thèmes
        updateFilterCounts();

        // 4. Initialise la frise chronologique
        initTimeline();

        // 5. Affiche ou masque le toggle "Inverser la carte"
        //    selon les types sélectionnés
        updateToggleVisibility();

        // 6. Attache les listeners de filtres
        //    ⚠️ Doit être ici (après updateFilterCounts) car les pills
        //    de type sont créées par footer-builder.js mais les pills
        //    de thème sont créées dynamiquement par updateFilterCounts.
        attachFilterListeners();

    } catch (error) {
        frontText.textContent = "Erreur !";
        frontText.style.color = "#ef4444";
        console.error(error);
    }
}

// ==========================================
// LISTENERS DES FILTRES
// ==========================================
function attachFilterListeners() {
    // Types (trad, voc, gr, read, def) — pills créées par footer-builder.js
    document.querySelectorAll('.type-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateActiveDeck();
            updateToggleVisibility();
        });
    });

    // Langues — pills créées par footer-builder.js
    document.querySelectorAll('.lang-filter').forEach(cb => {
        cb.addEventListener('change', () => {
            updateCounters();
            updateSession();
        });
    });

    // Thèmes (dynamiques) — les listeners sont attachés dans
    // updateFilterCounts() car les pills sont recréées à chaque appel.
}

// ==========================================
// BOUTONS D'ACTION
// ==========================================
btnTrue.onclick = () => handleAnswer('all_true');
btnFalse.onclick = () => handleAnswer('all_false');
btnValidate.onclick = () => handleAnswer('mixed');
btnRestart.onclick = () => initSession();

// ==========================================
// TOGGLE "INVERSER LA CARTE"
// (élément statique dans le HTML)
// ==========================================
reverseToggle.addEventListener('change', () => initSession());

// ==========================================
// RACCOURCIS CLAVIER
// ==========================================
document.addEventListener('keydown', (e) => {
    // Empêche le scroll / comportement par défaut
    if ([' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
    }

    // Espace : retourner la carte
    if (e.key === ' ') flipCard();

    // Flèche bas : forcer le flip (montrer le verso)
    if (e.key === 'ArrowDown') {
        if (!cardInner.classList.contains('is-flipped')) {
            cardInner.classList.add('is-flipped');
        }
    }

    // Flèche haut : forcer le flip (montrer le recto)
    if (e.key === 'ArrowUp') {
        if (cardInner.classList.contains('is-flipped')) {
            cardInner.classList.remove('is-flipped');
        }
    }

    // Entrée : restart si visible, sinon "Vrai"
    if (e.key === 'Enter') {
        if (btnRestart.style.display === 'flex') btnRestart.click();
        else if (btnTrue.style.display !== 'none') btnTrue.click();
    }

    // Flèche droite : valider si visible, sinon restart, sinon "Vrai"
    if (e.key === 'ArrowRight') {
        if (btnValidate.style.display === 'flex') btnValidate.click();
        else if (btnRestart.style.display === 'flex') btnRestart.click();
        else if (btnTrue.style.display !== 'none') btnTrue.click();
    }

    // Flèche gauche : "Faux" si visible
    if (e.key === 'ArrowLeft') {
        if (btnFalse.style.display !== 'none') btnFalse.click();
    }
});

// ==========================================
// DÉMARRAGE
// ==========================================
initApp();
