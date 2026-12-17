registerCardType('voc', {
    isSingleAnswer: true,
    canReverse: true,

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

    reverse(card) {
        const parsedTrad = parseTranslation(card.answer);
        const langKey = this.getLangKey(card);
        return [{
            id: card.id + "-rev",
            type: card.type,
            date: card.date,
            front: parsedTrad.text,
            isReversed: true,
            reversedLang: langKey,
            originalText: card.front,
            originalTrad: parsedTrad,
            deckId: card.deckId,
            deckName: card.deckName,
            answer: card.front
        }];
    }
});
