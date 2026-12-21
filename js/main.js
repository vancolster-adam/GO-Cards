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
        generateFormsCards();
        buildLevelFilter();  
        renderFilterPills();   // ⬅ remplace updateFilterCounts()
        initTimeline();
        updateToggleVisibility();
        // ⬅ plus de attachFilterListeners : fait dans renderFilterPills()
    } catch (error) {
        frontText.textContent = "Erreur !";
        frontText.style.color = "#ef4444";
        console.error(error);
    }
}
// ==========================================
// BOUTONS
// ==========================================
btnTrue.onclick = () => handleAnswer('all_true');

btnFalse.onclick = () => {
    if (!currentCard || isAnimating) return;
    
    // FORMS : pas de reveal/flip, notation directe
    if (currentCard.type && currentCard.type.startsWith('forms')) {
        handleAnswer('all_false');
        return;
    }

    // Carte non retournée → révéler la réponse et afficher le bouton bleu
    if (!cardInner.classList.contains('is-flipped') && btnFalse.style.display !== 'none') {
        if (currentCard.isCodingReversed) {
            // Coding inversé : pas de saisie, on montre directement le code attendu
            codingRevealAnswer = true;
            renderCard(currentCard);              // re-render le verso avec la réponse
            cardInner.classList.add('is-flipped'); // puis on retourne
        } else {
            pendingFalseReveal = true;
            flipCard();
        }
        btnTrue.style.display = 'none';
        btnFalse.style.display = 'none';
        btnValidate.style.display = 'flex';
        return;
    }

    handleAnswer('all_false');
};

btnValidate.onclick = () => {
    if (pendingFalseReveal || codingRevealAnswer) {
        pendingFalseReveal = false;
        codingRevealAnswer = false;
        handleAnswer('all_false');
        return;
    }
    handleAnswer('mixed');
};

btnRestart.onclick = () => initSession();

reverseToggle.addEventListener('change', () => initSession());

// ==========================================
// CLAVIER
// ==========================================
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA') return;   // ⬅ AJOUT (avant le preventDefault !)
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


console.log("main.js > v7");
