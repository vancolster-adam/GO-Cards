// ==========================================
// SYSTÈME DE COMMANDES CONSOLE
// Usage : cmd("theme : cyberpunk")
// ==========================================

// Cache des <link> créés à la demande (un par thème)
const THEME_LINKS = {};
let currentTheme = 'original';

// Noms qui signifient "pas de thème surchargé"
const THEME_RESET_ALIASES = [
    'original', 'origine', 'default', 'défaut', 'defaut',
    'off', 'none', ''
];

// Crée (mais n'insère pas) le <link> d'un thème
function ensureThemeLink(themeName) {
    if (THEME_LINKS[themeName]) return THEME_LINKS[themeName];

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `css/themes/${themeName}.css`;
    link.dataset.theme = themeName;
    link.onerror = () => {
        console.error(`❌ Thème introuvable : css/themes/${themeName}.css`);
        console.error('   → Vérifie le nom du fichier dans css/themes/');
    };
    link.onload = () => {
        console.log(`📥 Thème chargé : ${themeName}`);
    };

    THEME_LINKS[themeName] = link;
    return link;
}

// Active un thème (désactive tous les autres)
function setTheme(themeName) {
    const name = (themeName || '').trim().toLowerCase();

    // Désactive tous les thèmes connus
    Object.values(THEME_LINKS).forEach(l => { l.disabled = true; });

    // Retour au thème d'origine = juste désactiver les surcharges
    if (THEME_RESET_ALIASES.includes(name)) {
        currentTheme = 'original';
        return 'original';
    }

    // Active le thème demandé (l'insère dans <head> la 1ère fois)
    const link = ensureThemeLink(name);
    if (!link.parentNode) document.head.appendChild(link);
    link.disabled = false;
    currentTheme = name;
    return name;
}

// ==========================================
// REGISTRE DES COMMANDES
// ==========================================
const COMMANDS = {

    theme: {
        description: 'Change le thème visuel',
        usage: 'theme : <nom>',
        examples: ['theme : cyberpunk', 'theme : original'],
        run: (arg) => {
            const name = (arg || '').trim().toLowerCase();
            if (!name) {
                return `⚠️  Usage : theme : <nom>   |   Thème actuel : ${currentTheme}`;
            }
            const result = setTheme(name);
            return result === 'original'
                ? '✅ Thème d\'origine restauré'
                : `✅ Thème « ${result} » activé`;
        }
    },

    help: {
        description: 'Liste les commandes disponibles',
        usage: 'help',
        examples: ['help'],
        run: () => {
            let out = '⚡ Commandes disponibles :\n';
            Object.entries(COMMANDS).forEach(([key, cmd]) => {
                out += `\n  ${cmd.usage.padEnd(22)} — ${cmd.description}`;
                if (cmd.examples) {
                    out += '\n' + cmd.examples
                        .map(ex => `      ex: ${ex}`)
                        .join('\n');
                }
            });
            return out;
        }
    }
};

// ==========================================
// DISPATCHER
// Format accepté : "action : argument" ou "action argument"
// ==========================================
function runCommand(input) {
    if (typeof input !== 'string') return '⚠️  Commande invalide (string attendu)';

    const trimmed = input.trim();
    if (!trimmed) return '⚠️  Commande vide';

    let action, arg;
    if (trimmed.includes(':')) {
        // Priorité au séparateur ':' → "theme : cyberpunk"
        const idx = trimmed.indexOf(':');
        action = trimmed.slice(0, idx).trim().toLowerCase();
        arg = trimmed.slice(idx + 1).trim();
    } else {
        // Sinon : premier mot = action, reste = argument
        const parts = trimmed.split(/\s+/);
        action = parts[0].toLowerCase();
        arg = parts.slice(1).join(' ');
    }

    const cmd = COMMANDS[action];
    if (!cmd) return `⚠️  Commande inconnue : « ${action} »   (tape "help")`;

    try {
        return cmd.run(arg);
    } catch (err) {
        console.error(err);
        return `❌ Erreur dans « ${action} » : ${err.message}`;
    }
}

// ==========================================
// EXPOSITION GLOBALE (pour la console DevTools)
// ==========================================
window.cmd = runCommand;          // → cmd("theme : cyberpunk")
window.runCommand = runCommand;   // alias

// Message de démarrage dans la console
console.log(
    '%c⚡ Commandes prêtes',
    'color: #00f0ff; font-weight: bold; font-size: 1.1em;'
);
console.log('  cmd("theme : cyberpunk")   →  active le thème cyberpunk');
console.log('  cmd("theme : original")    →  retour au thème d\'origine');
console.log('  cmd("help")                →  liste les commandes');

console.log("commands.js > v1");
