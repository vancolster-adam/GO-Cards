// =========================================
// ÉTAT GLOBAL
// =========================================
window.deckData = window.deckData || [];

let allCards = [];
let activeDeck = [];
let sessionCards = [];
let currentCard = null;
let isAnimating = false;
let vocabDictionary = [];

// =========================================
// RÉFÉRENCES DOM
// =========================================
const frontText = document.getElementById('frontText');
const frontFlags = document.getElementById('frontFlags');
const answersContainer = document.getElementById('answersContainer');
const cardInner = document.getElementById('cardInner');
const btnTrue = document.getElementById('btnTrue');
const btnFalse = document.getElementById('btnFalse');
const btnValidate = document.getElementById('btnValidate');
const btnRestart = document.getElementById('btnRestart');
const countEnCours = document.querySelector('.en-cours .count');
const countConnus = document.querySelector('.connus .count');
const reverseToggle = document.getElementById('reverseCardToggle');
const toggleContainer = document.getElementById('toggleContainer');

const dateMinInput = document.getElementById('dateMin');
const dateMaxInput = document.getElementById('dateMax');
const dateDisplayStart = document.getElementById('dateDisplayStart');
const dateDisplayEnd = document.getElementById('dateDisplayEnd');

const tooltipEl = document.getElementById('global-tooltip');
