const SYMBOLS = [
  "🚀", "🎧", "🪐", "⚡", "🎯",
  "🧩", "🔥", "💎", "🌊", "🍀"
];

const DIFFICULTY_CONFIG = {
  easy: { pairs: 6, gridClass: "grid-easy" },
  medium: { pairs: 8, gridClass: "grid-medium" },
  hard: { pairs: 10, gridClass: "grid-hard" }
};

const boardEl = document.getElementById("game-board");
const difficultyEl = document.getElementById("difficulty");
const restartBtn = document.getElementById("restart-btn");
const movesEl = document.getElementById("moves-count");
const timerEl = document.getElementById("timer-display");
const matchesEl = document.getElementById("matches-count");
const bestScoreEl = document.getElementById("best-score");
const winModal = document.getElementById("win-modal");
const winSummary = document.getElementById("win-summary");
const playAgainBtn = document.getElementById("play-again-btn");

let flippedCards = [];
let matchedPairs = 0;
let totalPairs = 8;
let moves = 0;
let seconds = 0;
let timerId = null;
let lockBoard = false;
let gameStarted = false;

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(sec) {
  const mins = String(Math.floor(sec / 60)).padStart(2, "0");
  const remSec = String(sec % 60).padStart(2, "0");
  return `${mins}:${remSec}`;
}

function getBestKey(level) {
  return `memory_trainer_best_${level}`;
}

function updateBestScoreDisplay() {
  const level = difficultyEl.value;
  const saved = localStorage.getItem(getBestKey(level));
  bestScoreEl.textContent = saved ? `${saved} ход.` : "—";
}

function startTimer() {
  if (timerId) return;
  timerId = setInterval(() => {
    seconds += 1;
    timerEl.textContent = formatTime(seconds);
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function initGame() {
  stopTimer();
  const level = difficultyEl.value;
  const config = DIFFICULTY_CONFIG[level];

  totalPairs = config.pairs;
  matchedPairs = 0;
  moves = 0;
  seconds = 0;
  flippedCards = [];
  lockBoard = false;
  gameStarted = false;

  movesEl.textContent = "0";
  timerEl.textContent = "00:00";
  matchesEl.textContent = `0 / ${totalPairs}`;
  winModal.classList.add("hidden");
  updateBestScoreDisplay();

  boardEl.className = `game-board ${config.gridClass}`;
  boardEl.innerHTML = "";

  const chosen = SYMBOLS.slice(0, totalPairs);
  const deck = shuffle([...chosen, ...chosen]);

  deck.forEach((symbol, index) => {
    const cardBtn = document.createElement("button");
    cardBtn.type = "button";
    cardBtn.className = "card";
    cardBtn.dataset.symbol = symbol;
    cardBtn.setAttribute("aria-label", `Карточка ${index + 1}`);

    cardBtn.innerHTML = `
      <span class="card-face card-back"></span>
      <span class="card-face card-front">${symbol}</span>
    `;

    cardBtn.addEventListener("click", () => handleCardClick(cardBtn));
    boardEl.appendChild(cardBtn);
  });
}

function handleCardClick(card) {
  if (lockBoard) return;
  if (card.classList.contains("flipped") || card.classList.contains("matched")) return;

  if (!gameStarted) {
    gameStarted = true;
    startTimer();
  }

  card.classList.add("flipped");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    moves += 1;
    movesEl.textContent = String(moves);
    checkForMatch();
  }
}

function checkForMatch() {
  const [first, second] = flippedCards;
  const isMatch = first.dataset.symbol === second.dataset.symbol;

  if (isMatch) {
    first.classList.add("matched");
    second.classList.add("matched");
    flippedCards = [];
    matchedPairs += 1;
    matchesEl.textContent = `${matchedPairs} / ${totalPairs}`;

    if (matchedPairs === totalPairs) {
      handleWin();
    }
  } else {
    lockBoard = true;
    setTimeout(() => {
      first.classList.remove("flipped");
      second.classList.remove("flipped");
      flippedCards = [];
      lockBoard = false;
    }, 750);
  }
}

function handleWin() {
  stopTimer();
  const level = difficultyEl.value;
  const bestKey = getBestKey(level);
  const prevBest = Number(localStorage.getItem(bestKey));

  if (!prevBest || moves < prevBest) {
    localStorage.setItem(bestKey, String(moves));
    updateBestScoreDisplay();
  }

  winSummary.textContent = `Пар найдено: ${totalPairs}. Ходов: ${moves}, время: ${formatTime(seconds)}.`;
  winModal.classList.remove("hidden");
}

restartBtn.addEventListener("click", initGame);
difficultyEl.addEventListener("change", initGame);
playAgainBtn.addEventListener("click", initGame);

// Регистрация Service Worker для офлайн-режима PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service Worker не зарегистрирован:", err);
    });
  });
}

initGame();
