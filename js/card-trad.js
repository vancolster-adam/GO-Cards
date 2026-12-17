registerCardType('trad', {
    isSingleAnswer: false,
    canReverse: true,

    buildLangStatus(card) {
        const langStatus = {};
        Object.keys(card).forEach(key => {
            if (!TRAD_EXCLUDED_KEYS.includes(key)) {
                langStatus[key] = { stage: 0, dueTime: 0 };
            }
        });
        return langStatus;
    },

    getTargetLangs(card, selectedLangs) {
        return Object.keys(card.langStatus).filter(lang =>
            card.langStatus[lang].stage < 3 && selectedLangs.includes(lang)
        );
    },

    usesCheckbox(card, targetLangs) {
        return targetLangs.length > 1;
    },

    reverse(card, selectedLangs) {
        const langues = Object.keys(card).filter(key =>
            !TRAD_BASIC_META.includes(key) && selectedLangs.includes(key)
        );
        if (langues.length === 0) return [card];
        return langues.map(lang => {
            const parsedTrad = parseTranslation(card[lang]);
            const revCard = {
                id: card.id + "-rev-" + lang,
                type: card.type,
                date: card.date,
                front: parsedTrad.text,
                isReversed: true,
                reversedLang: lang,
                originalText: card.front,
                originalTrad: parsedTrad,
                deckId: card.deckId,
                deckName: card.deckName
            };
            revCard[lang] = card.front;
            return revCard;
        });
    }
});
