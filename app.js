/* === УПРАВЛЕНИЕ ВКЛАДКАМИ И ТАЙМЕРАМИ === */
const tabButtons = document.querySelectorAll(".tab-btn");
const gamePanels = document.querySelectorAll(".game-panel");
const resultModal = document.getElementById("result-modal");
const resultEmoji = document.getElementById("result-emoji");
const resultTitle = document.getElementById("result-title");
const resultSummary = document.getElementById("result-summary");
const modalActionBtn = document.getElementById("modal-action-btn");

let pendingTimeouts = [];
let activeModalRestart = null;

function registerTimeout(fn, delay) {
  const id = setTimeout(() => {
    pendingTimeouts = pendingTimeouts.filter((t) => t !== id);
    fn();
  }, delay);
  pendingTimeouts.push(id);
  return id;
}

function clearAllPendingTimeouts() {
  pendingTimeouts.forEach((id) => clearTimeout(id));
  pendingTimeouts = [];
}

function showModal(emoji, title, summary, onRestart) {
  resultEmoji.textContent = emoji;
  resultTitle.textContent = title;
  resultSummary.textContent = summary;
  activeModalRestart = onRestart;
  resultModal.classList.remove("hidden");
}

modalActionBtn.addEventListener("click", () => {
  resultModal.classList.add("hidden");
  if (typeof activeModalRestart === "function") {
    activeModalRestart();
  }
});

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    clearAllPendingTimeouts();
    stopPairsTimer();
    resultModal.classList.add("hidden");

    tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    gamePanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${target}`);
    });
  });
});

/* === ИГРА 1: НАЙДИ ПАРЫ === */
const SYMBOLS = ["🚀", "🎧", "🪐", "⚡", "🎯", "🧩", "🔥", "💎", "🌊", "🍀"];
const DIFFICULTY_CONFIG = {
  easy: { pairs: 6, gridClass: "grid-easy" },
  medium: { pairs: 8, gridClass: "grid-medium" },
  hard: { pairs: 10, gridClass: "grid-hard" }
};

const boardEl = document.getElementById("game-board");
const difficultyEl = document.getElementById("difficulty");
const restartPairsBtn = document.getElementById("restart-pairs-btn");
const movesEl = document.getElementById("moves-count");
const timerEl = document.getElementById("timer-display");
const matchesEl = document.getElementById("matches-count");
const bestPairsEl = document.getElementById("best-pairs");

let flippedCards = [];
let matchedPairs = 0;
let totalPairs = 8;
let moves = 0;
let seconds = 0;
let pairsTimerId = null;
let lockBoard = false;
let pairsStarted = false;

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

function updateBestPairsDisplay() {
  const saved = localStorage.getItem(`memory_pairs_best_${difficultyEl.value}`);
  bestPairsEl.textContent = saved ? `${saved} ход.` : "—";
}

function startPairsTimer() {
  if (pairsTimerId) return;
  pairsTimerId = setInterval(() => {
    seconds += 1;
    timerEl.textContent = formatTime(seconds);
  }, 1000);
}

function stopPairsTimer() {
  clearInterval(pairsTimerId);
  pairsTimerId = null;
}

function initPairsGame() {
  stopPairsTimer();
  const config = DIFFICULTY_CONFIG[difficultyEl.value];
  totalPairs = config.pairs;
  matchedPairs = 0;
  moves = 0;
  seconds = 0;
  flippedCards = [];
  lockBoard = false;
  pairsStarted = false;

  movesEl.textContent = "0";
  timerEl.textContent = "00:00";
  matchesEl.textContent = `0 / ${totalPairs}`;
  updateBestPairsDisplay();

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
  if (lockBoard || card.classList.contains("flipped") || card.classList.contains("matched")) return;

  if (!pairsStarted) {
    pairsStarted = true;
    startPairsTimer();
  }

  card.classList.add("flipped");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    moves += 1;
    movesEl.textContent = String(moves);
    const [first, second] = flippedCards;

    if (first.dataset.symbol === second.dataset.symbol) {
      first.classList.add("matched");
      second.classList.add("matched");
      flippedCards = [];
      matchedPairs += 1;
      matchesEl.textContent = `${matchedPairs} / ${totalPairs}`;

      if (matchedPairs === totalPairs) {
        stopPairsTimer();
        const key = `memory_pairs_best_${difficultyEl.value}`;
        const prev = Number(localStorage.getItem(key));
        if (!prev || moves < prev) {
          localStorage.setItem(key, String(moves));
          updateBestPairsDisplay();
        }
        showModal(
          "🎉",
          "Все пары найдены!",
          `Ходов: ${moves}, время: ${formatTime(seconds)}.`,
          initPairsGame
        );
      }
    } else {
      lockBoard = true;
      registerTimeout(() => {
        first.classList.remove("flipped");
        second.classList.remove("flipped");
        flippedCards = [];
        lockBoard = false;
      }, 700);
    }
  }
}

restartPairsBtn.addEventListener("click", initPairsGame);
difficultyEl.addEventListener("change", initPairsGame);

/* === ИГРА 2: МАТРИЦА ПАМЯТИ === */
const matrixBoardEl = document.getElementById("matrix-board");
const startMatrixBtn = document.getElementById("start-matrix-btn");
const matrixLevelEl = document.getElementById("matrix-level");
const matrixTargetsEl = document.getElementById("matrix-targets");
const matrixMistakesEl = document.getElementById("matrix-mistakes");
const bestMatrixEl = document.getElementById("best-matrix");
const matrixHintEl = document.getElementById("matrix-hint");

let matrixLevel = 1;
let matrixMistakes = 0;
let matrixTargets = new Set();
let matrixFound = new Set();
let matrixLocked = true;

function updateBestMatrixDisplay() {
  const saved = localStorage.getItem("memory_matrix_best");
  bestMatrixEl.textContent = saved ? `Ур. ${saved}` : "—";
}

function getMatrixConfig(level) {
  const gridSize = level < 4 ? 4 : 5;
  const targetCount = Math.min(3 + level, gridSize * gridSize - 3);
  return { gridSize, targetCount };
}

function renderMatrixGrid(gridSize) {
  matrixBoardEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  matrixBoardEl.innerHTML = "";
  const totalCells = gridSize * gridSize;

  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "matrix-cell";
    cell.dataset.index = String(i);
    cell.setAttribute("aria-label", `Клетка ${i + 1}`);
    cell.addEventListener("click", () => handleMatrixClick(cell, i));
    matrixBoardEl.appendChild(cell);
  }
}

function startMatrixLevel() {
  clearAllPendingTimeouts();
  const { gridSize, targetCount } = getMatrixConfig(matrixLevel);
  matrixLevelEl.textContent = String(matrixLevel);
  matrixTargetsEl.textContent = String(targetCount);
  matrixMistakesEl.textContent = `${matrixMistakes} / 3`;
  matrixHintEl.textContent = "Запоминай подсвеченные клетки...";
  matrixLocked = true;
  matrixFound = new Set();
  matrixTargets = new Set();

  renderMatrixGrid(gridSize);
  const totalCells = gridSize * gridSize;
  while (matrixTargets.size < targetCount) {
    matrixTargets.add(Math.floor(Math.random() * totalCells));
  }

  const cells = matrixBoardEl.querySelectorAll(".matrix-cell");
  matrixTargets.forEach((idx) => cells[idx].classList.add("lit"));

  registerTimeout(() => {
    cells.forEach((c) => c.classList.remove("lit"));
    matrixLocked = false;
    matrixHintEl.textContent = "Отметь клетки, которые светились!";
  }, 1400);
}

function resetMatrixGame() {
  matrixLevel = 1;
  matrixMistakes = 0;
  startMatrixLevel();
}

function handleMatrixClick(cell, index) {
  if (matrixLocked || matrixFound.has(index) || cell.classList.contains("wrong")) return;

  if (matrixTargets.has(index)) {
    cell.classList.add("correct");
    matrixFound.add(index);

    if (matrixFound.size === matrixTargets.size) {
      matrixLocked = true;
      const prevBest = Number(localStorage.getItem("memory_matrix_best")) || 0;
      if (matrixLevel > prevBest) {
        localStorage.setItem("memory_matrix_best", String(matrixLevel));
        updateBestMatrixDisplay();
      }
      matrixHintEl.textContent = "Верно! Переходим на следующий уровень...";
      matrixLevel += 1;
      registerTimeout(startMatrixLevel, 900);
    }
  } else {
    cell.classList.add("wrong");
    matrixMistakes += 1;
    matrixMistakesEl.textContent = `${matrixMistakes} / 3`;

    if (matrixMistakes >= 3) {
      matrixLocked = true;
      showModal(
        "🔲",
        "Игра окончена",
        `Ты дошёл(а) до ${matrixLevel} уровня в «Матрице памяти».`,
        resetMatrixGame
      );
    }
  }
}

startMatrixBtn.addEventListener("click", resetMatrixGame);

/* === ИГРА 3: ЦЕПОЧКА СИГНАЛОВ === */
const seqBoardEl = document.getElementById("seq-board");
const startSeqBtn = document.getElementById("start-seq-btn");
const seqRoundEl = document.getElementById("seq-round");
const seqLengthEl = document.getElementById("seq-length");
const seqStatusEl = document.getElementById("seq-status");
const bestSeqEl = document.getElementById("best-seq");
const seqHintEl = document.getElementById("seq-hint");

let sequence = [];
let userStep = 0;
let seqLocked = true;

function updateBestSeqDisplay() {
  const saved = localStorage.getItem("memory_seq_best");
  bestSeqEl.textContent = saved ? `Раунд ${saved}` : "—";
}

function buildSeqBoard() {
  seqBoardEl.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = "seq-pad";
    pad.setAttribute("aria-label", `Сигнал ${i + 1}`);
    pad.addEventListener("click", () => handleSeqPadClick(pad, i));
    seqBoardEl.appendChild(pad);
  }
}

function flashPad(index, duration = 380) {
  const pads = seqBoardEl.querySelectorAll(".seq-pad");
  const pad = pads[index];
  if (!pad) return;
  pad.classList.add("flash");
  registerTimeout(() => pad.classList.remove("flash"), duration);
}

function nextSeqRound() {
  seqLocked = true;
  userStep = 0;
  sequence.push(Math.floor(Math.random() * 9));

  const round = sequence.length;
  seqRoundEl.textContent = String(round);
  seqLengthEl.textContent = String(round);
  seqStatusEl.textContent = "Смотри";
  seqHintEl.textContent = "Внимательно следи за последовательностью...";

  sequence.forEach((padIdx, step) => {
    registerTimeout(() => flashPad(padIdx, 360), 500 + step * 580);
  });

  registerTimeout(() => {
    seqLocked = false;
    seqStatusEl.textContent = "Повторяй";
    seqHintEl.textContent = "Твоя очередь! Повтори цепочку.";
  }, 550 + sequence.length * 580);
}

function startSeqGame() {
  clearAllPendingTimeouts();
  sequence = [];
  nextSeqRound();
}

function handleSeqPadClick(pad, index) {
  if (seqLocked) return;

  if (index === sequence[userStep]) {
    flashPad(index, 220);
    userStep += 1;

    if (userStep === sequence.length) {
      seqLocked = true;
      const clearedRound = sequence.length;
      const prevBest = Number(localStorage.getItem("memory_seq_best")) || 0;
      if (clearedRound > prevBest) {
        localStorage.setItem("memory_seq_best", String(clearedRound));
        updateBestSeqDisplay();
      }
      seqStatusEl.textContent = "Верно!";
      registerTimeout(nextSeqRound, 800);
    }
  } else {
    seqLocked = true;
    pad.classList.add("error");
    registerTimeout(() => pad.classList.remove("error"), 400);
    seqStatusEl.textContent = "Ошибка";
    showModal(
      "✨",
      "Цепочка прервалась",
      `Твой результат: ${sequence.length} раунд(ов).`,
      startSeqGame
    );
  }
}

startSeqBtn.addEventListener("click", startSeqGame);

/* === ИНИЦИАЛИЗАЦИЯ === */
updateBestPairsDisplay();
updateBestMatrixDisplay();
updateBestSeqDisplay();
initPairsGame();
renderMatrixGrid(4);
buildSeqBoard();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
