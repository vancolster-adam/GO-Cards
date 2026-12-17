// =========================================
// ÉVÉNEMENTS
// =========================================
btnTrue.onclick = () => handleAnswer('all_true');
btnFalse.onclick = () => handleAnswer('all_false');
btnValidate.onclick = () => handleAnswer('mixed');
btnRestart.onclick = () => initSession();

document.querySelectorAll('.lang-filter').forEach(cb => {
    cb.addEventListener('change', () => { updateCounters(); updateSession(); });
});
document.querySelectorAll('.type-filter').forEach(cb => {
    cb.addEventListener('change', () => { updateActiveDeck(); updateToggleVisibility(); });
});
reverseToggle.addEventListener('change', () => { initSession(); });

document.addEventListener('keydown', (e) => {
    if ([' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    if (e.key === ' ') flipCard();
    if (e.key === 'ArrowDown') { if (!cardInner.classList.contains('is-flipped')) cardInner.classList.add('is-flipped'); }
    if (e.key === 'ArrowUp') { if (cardInner.classList.contains('is-flipped')) cardInner.classList.remove('is-flipped'); }
    if (e.key === 'Enter') {
        if (btnRestart.style.display === 'flex') btnRestart.click();
        else if (btnTrue.style.display !== 'none') btnTrue.click();
    }
    if (e
