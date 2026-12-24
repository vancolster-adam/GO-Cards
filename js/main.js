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
        computeAllLevels(); 
        buildPostSessionFilter();  
        renderFilterPills();   // ⬅ remplace updateFilterCounts()
        initTimeline();
        updateToggleVisibility();
        // ⬅ plus de attachFilterListeners : fait dans renderFilterPills()
    } catch (error) {
        frontText.textContent = "Erreur !";
        frontText.style.color = 'var(--accent-danger)';
        console.error(error);
    }
}
// ==========================================
// BOUTONS
// ==========================================
btnTrue.onclick = () => handleAnswer('all_true');

btnFalse.onclick = () => {
    if (!currentCard || isAnimating) return;
    if (uiState !== 'question') return;

    // FORMS : révéler la réponse dans le feedback, puis ➔
    if (isInputType(currentCard.type)) {
        revealFormsAnswer();
        setButtons('revealed');
        return;
    }

    // CODING INVERSÉ : toujours révéler (le texte de la question n'est pas la réponse)
    if (currentCard.isCodingReversed) {
        uiState = 'revealed';
        renderCard(currentCard);
        cardInner.classList.add('is-flipped');
        setButtons('revealed');
        return;
    }

    // CARTES NORMAles (trad/voc/gr/read/def)
    if (!cardInner.classList.contains('is-flipped')) {
        flipCard();
        setButtons('revealed');
        return;
    }

    // Déjà retournée → réponse déjà visible → marquer faux directement
    handleAnswer('all_false');
};

btnValidate.onclick = () => {
    if (!currentCard || isAnimating) return;

    if (uiState === 'revealed') {
        handleAnswer('all_false');
        return;
    }

    if (uiState === 'checked') {
        if (isMultiAnswerType(currentCard.type) && !currentCard.isReversed) {
            handleAnswer('mixed');
        } else {
            handleAnswer(formsCheckResult === 'correct' ? 'all_true' : 'all_false');
        }
        return;
    }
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


console.log("main.js > v1");
