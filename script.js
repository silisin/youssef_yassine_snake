/* =========================================================
   SNAKE – HTML5 Canvas, vanilla JavaScript
   ========================================================= */

// ---------- Constants ----------
const COLS = 20;                       // grid is COLS x COLS
const CELL = 24;                       // size of one cell in canvas pixels (480 / 20)
const LEVELS = { easy: 150, normal: 110, hard: 80 };   // ms per move at start
const MIN_DELAY = 50;                  // fastest possible speed
const BONUS_LIFETIME = 30;             // gold food disappears after 30 moves
const DIRS = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
};

// ---------- DOM references ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const levelEl = document.getElementById("level");
const wrapEl = document.getElementById("wrap");
const overlay = document.getElementById("overlay");
const ovTitle = document.getElementById("ovTitle");
const ovText = document.getElementById("ovText");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

// ---------- Game state ----------
let snake, dir, inputQueue, food, bonus, score, best;
let status = "ready";                  // "ready" | "running" | "paused" | "over"
let lastStep = 0;                      // timestamp of last move

// ---------- localStorage helpers (wrapped: storage can be blocked) ----------
// One best score per mode, e.g. "snake-best-normal-walls"
function storageKey() {
  return `snake-best-${levelEl.value}-${wrapEl.checked ? "wrap" : "walls"}`;
}
function loadBest() {
  try { return parseInt(localStorage.getItem(storageKey()), 10) || 0; }
  catch (e) { return 0; }
}
function saveBest() {
  try { localStorage.setItem(storageKey(), String(best)); } catch (e) { /* ignore */ }
}

// ---------- Setup / reset ----------
function resetGame() {
  const mid = Math.floor(COLS / 2);
  snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
  dir = DIRS.right;
  inputQueue = [];                     // buffered turns (so quick key presses aren't lost)
  bonus = null;
  score = 0;
  best = loadBest();
  food = randomFreeCell();
  updateHud();
}

// Returns a random cell not occupied by the snake or the bonus
function randomFreeCell() {
  let cell;
  do {
    cell = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * COLS) };
  } while (snake.some(s => s.x === cell.x && s.y === cell.y) ||
           (bonus && bonus.x === cell.x && bonus.y === cell.y));
  return cell;
}

function updateHud() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
}

// ---------- Speed: gets faster every 5 points ----------
function currentDelay() {
  const base = LEVELS[levelEl.value];
  return Math.max(MIN_DELAY, base - Math.floor(score / 5) * 5);
}

// ---------- Input ----------
// Queue a direction; ignore 180° reversals (checked against the last queued direction)
function queueTurn(name) {
  const next = DIRS[name];
  const last = inputQueue.length ? inputQueue[inputQueue.length - 1] : dir;
  if (next.x === -last.x && next.y === -last.y) return;   // reverse -> ignore
  if (next === last) return;                               // same direction -> ignore
  if (inputQueue.length < 2) inputQueue.push(next);
}

const KEYMAP = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right",
  W: "up", S: "down", A: "left", D: "right"
};

document.addEventListener("keydown", (e) => {
  if (KEYMAP[e.key]) {
    e.preventDefault();                // stop the page from scrolling
    if (status === "ready" || status === "over") startGame();
    queueTurn(KEYMAP[e.key]);
  } else if (e.key === " ") {
    if (e.target.tagName === "BUTTON" || e.target.tagName === "SELECT") return;
    e.preventDefault();
    togglePause();
  }
});

// On-screen buttons
document.querySelectorAll(".dpad button").forEach(btn => {
  btn.addEventListener("click", () => {
    if (status === "ready" || status === "over") startGame();
    queueTurn(btn.dataset.dir);
  });
});

// Swipe gestures on the canvas
let touchStart = null;
canvas.addEventListener("touchstart", (e) => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvas.addEventListener("touchend", (e) => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;  // too short to be a swipe
  if (status === "ready" || status === "over") startGame();
  if (Math.abs(dx) > Math.abs(dy)) queueTurn(dx > 0 ? "right" : "left");
  else queueTurn(dy > 0 ? "down" : "up");
});

// ---------- Game flow ----------
function startGame() {
  resetGame();
  status = "running";
  lastStep = performance.now();
  overlay.classList.add("hidden");
  pauseBtn.textContent = "Pause";
}

function togglePause() {
  if (status === "running") {
    status = "paused";
    showOverlay("Paused", "Press Space or Resume to keep playing.", "Resume");
    pauseBtn.textContent = "Resume";
  } else if (status === "paused") {
    status = "running";
    lastStep = performance.now();
    overlay.classList.add("hidden");
    pauseBtn.textContent = "Pause";
  }
}

function showOverlay(title, text, btnLabel) {
  ovTitle.textContent = title;
  ovText.textContent = text;
  startBtn.textContent = btnLabel;
  overlay.classList.remove("hidden");
}

function gameOver() {
  status = "over";
  canvas.classList.remove("shake");
  void canvas.offsetWidth;             // restart the CSS animation
  canvas.classList.add("shake");
  const record = score > 0 && score >= best;
  showOverlay("Game over",
    record ? `New best score: ${score}!` : `You scored ${score}. Best: ${best}.`,
    "Play again");
}

startBtn.addEventListener("click", () => {
  if (status === "paused") togglePause(); else startGame();
});
pauseBtn.addEventListener("click", () => {
  if (status === "running" || status === "paused") togglePause();
});

// Changing level / wrap mode loads that mode's best score and resets the board
[levelEl, wrapEl].forEach(el => el.addEventListener("change", () => {
  status = "ready";
  resetGame();
  showOverlay("Ready?", "Mode changed. Press Play or any arrow key.", "Play");
  pauseBtn.textContent = "Pause";
  el.blur();                           // so Space doesn't re-trigger the control
}));

// ---------- One game tick: move the snake ----------
function step() {
  if (inputQueue.length) dir = inputQueue.shift();

  let head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Walls: wrap around or die
  if (wrapEl.checked) {
    head.x = (head.x + COLS) % COLS;
    head.y = (head.y + COLS) % COLS;
  } else if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= COLS) {
    return gameOver();
  }

  const eatsFood = head.x === food.x && head.y === food.y;
  const eatsBonus = bonus && head.x === bonus.x && head.y === bonus.y;

  // Self-collision. When not growing, the tail will move away, so ignore it.
  const body = (eatsFood || eatsBonus) ? snake : snake.slice(0, -1);
  if (body.some(s => s.x === head.x && s.y === head.y)) return gameOver();

  snake.unshift(head);                 // add new head

  if (eatsFood) {
    addScore(1);
    food = randomFreeCell();
    // 20% chance to spawn a bonus if there is none
    if (!bonus && Math.random() < 0.2) {
      bonus = { ...randomFreeCell(), ttl: BONUS_LIFETIME };
    }
  } else if (eatsBonus) {
    addScore(5);
    bonus = null;
  } else {
    snake.pop();                       // no food: remove tail (snake keeps its length)
  }

  // Bonus countdown
  if (bonus && --bonus.ttl <= 0) bonus = null;
}

function addScore(points) {
  score += points;
  if (score > best) { best = score; saveBest(); }
  updateHud();
  scoreEl.classList.remove("pop");
  void scoreEl.offsetWidth;
  scoreEl.classList.add("pop");
}

// ---------- Drawing ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function draw(time) {
  // Checkerboard background
  for (let y = 0; y < COLS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = (x + y) % 2 ? "#2b2d4a" : "#2f3152";
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  // Normal food: pulsing circle
  const pulse = 1 + Math.sin(time / 180) * 0.12;
  ctx.fillStyle = "#ef476f";
  ctx.beginPath();
  ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, (CELL / 2 - 4) * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Bonus food: gold diamond that blinks when about to vanish
  if (bonus && (bonus.ttl > 8 || Math.floor(time / 150) % 2)) {
    const cx = bonus.x * CELL + CELL / 2, cy = bonus.y * CELL + CELL / 2, r = CELL / 2 - 2;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath(); ctx.fill();
  }

  // Snake body: colour fades from amber (head) to teal (tail)
  snake.forEach((seg, i) => {
    const t = i / Math.max(1, snake.length - 1);
    ctx.fillStyle = `hsl(${42 + t * 130}, 90%, ${58 - t * 8}%)`;
    roundRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2, i === 0 ? 9 : 6);
  });

  // Eyes on the head, placed according to direction
  const h = snake[0];
  const hx = h.x * CELL + CELL / 2, hy = h.y * CELL + CELL / 2;
  const px = -dir.y * 5, py = dir.x * 5;        // perpendicular offset between the eyes
  ctx.fillStyle = "#232640";
  [-1, 1].forEach(side => {
    ctx.beginPath();
    ctx.arc(hx + dir.x * 4 + px * side, hy + dir.y * 4 + py * side, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ---------- Main loop (requestAnimationFrame + time accumulator) ----------
function loop(time) {
  if (status === "running" && time - lastStep >= currentDelay()) {
    lastStep = time;
    step();
  }
  draw(time);
  requestAnimationFrame(loop);
}

// ---------- Init ----------
resetGame();
requestAnimationFrame(loop);
