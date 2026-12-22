'use strict';

// --- Réglages de base ---
const COLS = 10;   // nombre de colonnes de la grille
const ROWS = 20;   // nombre de lignes de la grille
const CELL = 30;   // taille d'une cellule, en pixels

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

canvas.width = COLS * CELL;    // 10 x 30 = 300 px
canvas.height = ROWS * CELL;   // 20 x 30 = 600 px

// Index 0 = case vide, 1 à 7 = couleur d'une pièce
const COLORS = [
  null,
  '#56b6c2',   // 1 : cyan
  '#e5c07b',   // 2 : jaune
  '#c678dd',   // 3 : violet
  '#98c379',   // 4 : vert
  '#e06c75',   // 5 : rouge
  '#61afef',   // 6 : bleu
  '#d19a66',   // 7 : orange
];

// Les 7 tétrominos. Chaque nombre correspond à une couleur de COLORS.
const PIECES = {
  I: [[0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]],
  O: [[2, 2],
      [2, 2]],
  T: [[0, 3, 0],
      [3, 3, 3],
      [0, 0, 0]],
  S: [[0, 4, 4],
      [4, 4, 0],
      [0, 0, 0]],
  Z: [[5, 5, 0],
      [0, 5, 5],
      [0, 0, 0]],
  J: [[6, 0, 0],
      [6, 6, 6],
      [0, 0, 0]],
  L: [[0, 0, 7],
      [7, 7, 7],
      [0, 0, 0]],
};

// Crée un tableau de tableaux (width colonnes x height lignes) rempli de 0
function createMatrix(width, height) {
  const matrix = [];
  for (let y = 0; y < height; y++) {
    matrix.push(new Array(width).fill(0));
  }
  return matrix;
}

const board = createMatrix(COLS, ROWS);

let piece = null;
let nextKey = null;

let score = 0;
let lines = 0;
let level = 1;

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

let paused = false;
let gameOver = false;

// --- Panneau d'information (score, lignes, niveau, pièce suivante) ---
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

function updateHud() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function addScore(points) {
  score += points;
  updateHud();
}

// Dessine l'aperçu de la prochaine pièce dans son petit canvas
function drawNext() {
  nextCtx.fillStyle = '#101417';
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

  const matrix = PIECES[nextKey];
  const size = 24;
  const offsetX = (nextCanvas.width / size - matrix.length) / 2;    // centrage
  const offsetY = (nextCanvas.height / size - matrix.length) / 2;
  drawMatrix(nextCtx, matrix, offsetX, offsetY, size);
}

// Renvoie true si la pièce p touche un mur, le sol ou un bloc déjà posé dans grid
function collide(grid, p) {
  for (let y = 0; y < p.matrix.length; y++) {
    for (let x = 0; x < p.matrix[y].length; x++) {
      if (p.matrix[y][x] === 0) continue;          // case vide de la pièce : rien à tester

      const gx = x + p.x;                          // position de la cellule dans la grille
      const gy = y + p.y;

      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;   // mur gauche, mur droit ou sol
      if (gy >= 0 && grid[gy][gx] !== 0) return true;        // un bloc est déjà là
    }
  }
  return false;
}

// Recopie la pièce p dans la grille : elle devient définitivement part du décor
function merge(grid, p) {
  for (let y = 0; y < p.matrix.length; y++) {
    for (let x = 0; x < p.matrix[y].length; x++) {
      if (p.matrix[y][x] !== 0) {
        grid[y + p.y][x + p.x] = p.matrix[y][x];
      }
    }
  }
}

// Fait pivoter une matrice carrée. dir = 1 (sens horaire) ou -1 (anti-horaire)
function rotate(matrix, dir) {
  const n = matrix.length;
  const result = createMatrix(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (dir > 0) {
        result[x][n - 1 - y] = matrix[y][x];
      } else {
        result[n - 1 - x][y] = matrix[y][x];
      }
    }
  }
  return result;
}

// « Sac de 7 » : chaque pièce sort une fois avant que le sac soit remélangé
let bag = [];

function nextType() {
  if (bag.length === 0) {
    bag = Object.keys(PIECES);                         // ['I', 'O', 'T', 'S', 'Z', 'J', 'L']
    for (let i = bag.length - 1; i > 0; i--) {         // mélange de Fisher-Yates
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
}

function spawnPiece() {
  const type = nextKey;
  nextKey = nextType();
  piece = {
    matrix: PIECES[type].map(row => [...row]),
    x: 0,
    y: 0,
  };
  piece.x = Math.floor((COLS - piece.matrix.length) / 2);
  drawNext();

  // Si la nouvelle pièce touche déjà quelque chose, la pile a atteint le haut : c'est perdu
  if (collide(board, piece)) {
    gameOver = true;
  }
}

function movePiece(dir) {
  piece.x += dir;
  if (collide(board, piece)) {
    piece.x -= dir;
  }
}

function moveDown() {
  piece.y++;
  dropCounter = 0;
  if (collide(board, piece)) {
    piece.y--;
    lockPiece();
    return false;
  }
  return true;
}

function hardDrop() {
  let rows = 0;
  while (moveDown()) rows++;   // on compte les lignes parcourues
  addScore(rows * 2);          // 2 points par ligne de chute directe
}

function rotatePiece(dir) {
  const originalMatrix = piece.matrix;
  const originalX = piece.x;

  piece.matrix = rotate(piece.matrix, dir);

  // « Wall kick » : si la rotation heurte un mur, on essaie de décaler la pièce
  for (const offset of [0, -1, 1, -2, 2]) {
    piece.x = originalX + offset;
    if (!collide(board, piece)) return;   // une position libre est trouvée
  }

  piece.matrix = originalMatrix;          // aucune place : on annule la rotation
  piece.x = originalX;
}

const LINE_POINTS = [0, 100, 300, 500, 800];   // points selon le nombre de lignes d'un coup

function clearLines() {
  let cleared = 0;

  for (let y = ROWS - 1; y >= 0; ) {
    if (board[y].every(value => value !== 0)) {
      board.splice(y, 1);                        // on retire la ligne pleine...
      board.unshift(new Array(COLS).fill(0));    // ...et on ajoute une ligne vide en haut
      cleared++;                                 // on ne change pas y : la ligne du dessus a glissé ici
    } else {
      y--;                                       // sinon on remonte d'une ligne
    }
  }

  if (cleared > 0) {
    lines += cleared;
    addScore(LINE_POINTS[cleared] * level);
    level = Math.floor(lines / 10) + 1;                       // +1 niveau toutes les 10 lignes
    dropInterval = Math.max(100, 1000 - (level - 1) * 80);    // la chute accélère
    updateHud();
  }
}

function lockPiece() {
  merge(board, piece);
  clearLines();
  spawnPiece();
}

// Remet tout à zéro pour une nouvelle partie
function resetGame() {
  for (const row of board) row.fill(0);
  score = 0;
  lines = 0;
  level = 1;
  dropInterval = 1000;
  dropCounter = 0;
  paused = false;
  gameOver = false;
  bag = [];
  nextKey = nextType();
  spawnPiece();
  updateHud();
}

// Dessine UNE cellule colorée à la position (x, y) de la grille
function drawCell(context, x, y, value, size = CELL) {
  const px = x * size;
  const py = y * size;

  context.fillStyle = COLORS[value];
  context.fillRect(px, py, size, size);

  context.fillStyle = 'rgba(255, 255, 255, 0.22)';   // petit reflet en haut
  context.fillRect(px, py, size, size / 6);

  context.strokeStyle = 'rgba(0, 0, 0, 0.45)';       // contour sombre
  context.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
}

// Dessine toutes les cellules non vides d'une matrice, décalée de (offsetX, offsetY)
function drawMatrix(context, matrix, offsetX = 0, offsetY = 0, size = CELL) {
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      if (matrix[y][x] !== 0) {
        drawCell(context, x + offsetX, y + offsetY, matrix[y][x], size);
      }
    }
  }
}

// Quadrillage discret pour mieux voir les cellules
function drawGrid() {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, canvas.height);
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(canvas.width, y * CELL + 0.5);
  }
  ctx.stroke();
}

// Voile sombre + message au centre du plateau (pause, game over)
function drawOverlay(title, subtitle) {
  ctx.fillStyle = 'rgba(10, 13, 12, 0.75)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 8);

  ctx.fillStyle = '#c7cecb';
  ctx.font = '15px sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#101417';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawMatrix(ctx, board);
  drawMatrix(ctx, piece.matrix, piece.x, piece.y);

  if (gameOver) {
    drawOverlay('GAME OVER', 'Entrée pour rejouer');
  } else if (paused) {
    drawOverlay('PAUSE', 'P pour reprendre');
  }
}

document.addEventListener('keydown', (event) => {
  // Une touche maintenue enfoncée se répète : on ignore les répétitions de P, Entrée et Espace
  if (event.repeat && ['KeyP', 'Enter', 'Space'].includes(event.code)) {
    event.preventDefault();
    return;
  }
  if (event.code === 'Enter' && gameOver) {   // rejouer
    resetGame();
    return;
  }
  if (event.code === 'KeyP' && !gameOver) {   // pause / reprise
    paused = !paused;
    return;
  }
  if (paused || gameOver) return;             // pendant la pause : plus de commandes

  switch (event.code) {
    case 'ArrowLeft':  movePiece(-1);   break;
    case 'ArrowRight': movePiece(1);    break;
    case 'ArrowDown':  if (moveDown()) addScore(1); break;
    case 'ArrowUp':
    case 'KeyX':       rotatePiece(1);  break;
    case 'KeyZ':       rotatePiece(-1); break;
    case 'Space':      hardDrop();      break;
    default: return;
  }
  event.preventDefault();
});

function update(time = 0) {
  const delta = Math.min(time - lastTime, 100);
  lastTime = time;

  if (!paused && !gameOver) {      // le temps ne s'écoule que si la partie est en cours
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      moveDown();
    }
  }

  draw();
  requestAnimationFrame(update);
}

resetGame();   // initialise la partie
update();
