registerCardType('read', {
    isSingleAnswer: true,
    canReverse: false,

    getLangKey(card) {
        return card.type.split('-')[1] || 'en';
    },

    buildLangStatus(card) {
        const langKey = this.getLangKey(card);
        return { [langKey]: { stage: 0, dueTime: 0 } };
    },

    getTargetLangs(card) {
        const langKey = this.getLangKey(card);
        return card.langStatus[langKey].stage < 3 ? [langKey] : [];
    },

    usesCheckbox() { return false; },

    reverse(card) { return [card]; }
});
