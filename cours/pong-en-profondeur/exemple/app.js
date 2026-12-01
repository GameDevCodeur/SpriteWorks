'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const difficultySelect = document.getElementById('difficulty');
const muteBtn = document.getElementById('muteBtn');

const WINNING_SCORE = 7;
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60 degrés

const AI_PROFILES = {
  easy:   { speed: 240, reactionX: 0.45, deadZone: 24 },
  medium: { speed: 350, reactionX: 0.25, deadZone: 12 },
  hard:   { speed: 460, reactionX: 0.05, deadZone: 4 }
};

const sound = (() => {
  let audioCtx = null;
  let muted = false;

  function beep(freq, duration = 0.06, type = 'square') {
    if (muted) return;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  return {
    paddle: () => beep(640, 0.05, 'square'),
    wall:   () => beep(320, 0.04, 'triangle'),
    score:  () => beep(160, 0.25, 'sawtooth'),
    toggleMute: () => { muted = !muted; return muted; }
  };
})();

const state = {
  mode: 'MENU', // MENU | PLAYING | PAUSED | GAMEOVER
  winner: '',
  lastTime: 0,
  keys: {},
  trail: [],
  player: { x: 24, y: canvas.height / 2 - 45, w: 12, h: 90, speed: 440, score: 0 },
  ai:     { x: canvas.width - 36, y: canvas.height / 2 - 45, w: 12, h: 90, score: 0 },
  ball:   { x: canvas.width / 2, y: canvas.height / 2, r: 8, vx: 0, vy: 0, speed: 380 }
};

function resetBall(direction = 1) {
  const b = state.ball;
  b.x = canvas.width / 2;
  b.y = canvas.height / 2;
  b.speed = 380;
  state.trail.length = 0;

  const angle = (Math.random() * 0.6 - 0.3);
  b.vx = Math.cos(angle) * b.speed * direction;
  b.vy = Math.sin(angle) * b.speed;
}

function startNewGame() {
  state.player.score = 0;
  state.ai.score = 0;
  state.player.y = canvas.height / 2 - state.player.h / 2;
  state.ai.y = canvas.height / 2 - state.ai.h / 2;
  state.mode = 'PLAYING';
  resetBall(Math.random() < 0.5 ? 1 : -1);
}

function checkAABB(ball, paddle) {
  return (
    ball.x - ball.r < paddle.x + paddle.w &&
    ball.x + ball.r > paddle.x &&
    ball.y - ball.r < paddle.y + paddle.h &&
    ball.y + ball.r > paddle.y
  );
}

function update(dt) {
  if (state.mode !== 'PLAYING') return;

  const { player, ai, ball, keys } = state;

  if (keys['ArrowUp'] || keys['KeyW'] || keys['KeyZ']) {
    player.y -= player.speed * dt;
  }
  if (keys['ArrowDown'] || keys['KeyS']) {
    player.y += player.speed * dt;
  }
  player.y = Math.max(0, Math.min(canvas.height - player.h, player.y));

  const profile = AI_PROFILES[difficultySelect.value] || AI_PROFILES.medium;
  const aiCenter = ai.y + ai.h / 2;
  const targetY = (ball.vx > 0 && ball.x > canvas.width * profile.reactionX)
    ? ball.y
    : canvas.height / 2;

  const diff = targetY - aiCenter;
  if (Math.abs(diff) > profile.deadZone) {
    ai.y += Math.sign(diff) * profile.speed * dt;
  }
  ai.y = Math.max(0, Math.min(canvas.height - ai.h, ai.y));

  state.trail.push({ x: ball.x, y: ball.y });
  if (state.trail.length > 10) state.trail.shift();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy = Math.abs(ball.vy);
    sound.wall();
  } else if (ball.y + ball.r >= canvas.height) {
    ball.y = canvas.height - ball.r;
    ball.vy = -Math.abs(ball.vy);
    sound.wall();
  }

  if (ball.vx < 0 && checkAABB(ball, player)) {
    const intersect = (ball.y - (player.y + player.h / 2)) / (player.h / 2);
    const clamped = Math.max(-1, Math.min(1, intersect));
    const bounceAngle = clamped * MAX_BOUNCE_ANGLE;
    ball.speed = Math.min(ball.speed * 1.04, 780);
    ball.x = player.x + player.w + ball.r;
    ball.vx = Math.cos(bounceAngle) * ball.speed;
    ball.vy = Math.sin(bounceAngle) * ball.speed;
    sound.paddle();
  } else if (ball.vx > 0 && checkAABB(ball, ai)) {
    const intersect = (ball.y - (ai.y + ai.h / 2)) / (ai.h / 2);
    const clamped = Math.max(-1, Math.min(1, intersect));
    const bounceAngle = clamped * MAX_BOUNCE_ANGLE;
    ball.speed = Math.min(ball.speed * 1.04, 780);
    ball.x = ai.x - ball.r;
    ball.vx = -Math.cos(bounceAngle) * ball.speed;
    ball.vy = Math.sin(bounceAngle) * ball.speed;
    sound.paddle();
  }

  if (ball.x + ball.r < 0) {
    ai.score++;
    sound.score();
    checkVictory() || resetBall(1);
  } else if (ball.x - ball.r > canvas.width) {
    player.score++;
    sound.score();
    checkVictory() || resetBall(-1);
  }
}

function checkVictory() {
  if (state.player.score >= WINNING_SCORE || state.ai.score >= WINNING_SCORE) {
    state.mode = 'GAMEOVER';
    state.winner = state.player.score >= WINNING_SCORE ? 'Vous avez gagné !' : 'L’IA remporte la partie';
    return true;
  }
  return false;
}

function render() {
  ctx.fillStyle = '#0f161c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.font = 'bold 64px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.player.score, canvas.width * 0.25, 80);
  ctx.fillText(state.ai.score, canvas.width * 0.75, 80);

  ctx.fillStyle = '#2aa379';
  ctx.fillRect(state.player.x, state.player.y, state.player.w, state.player.h);
  ctx.fillStyle = '#e6edf3';
  ctx.fillRect(state.ai.x, state.ai.y, state.ai.w, state.ai.h);

  state.trail.forEach((pt, idx) => {
    const ratio = (idx + 1) / state.trail.length;
    ctx.fillStyle = `rgba(42, 163, 121, ${ratio * 0.3})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, state.ball.r * ratio, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2);
  ctx.fill();

  if (state.mode !== 'PLAYING') {
    ctx.fillStyle = 'rgba(11, 15, 19, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    if (state.mode === 'MENU') {
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText('PONG EN PROFONDEUR', canvas.width / 2, canvas.height / 2 - 20);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#2aa379';
      ctx.fillText('Appuyez sur Espace ou cliquez pour démarrer (7 points)', canvas.width / 2, canvas.height / 2 + 22);
    } else if (state.mode === 'PAUSED') {
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.fillText('PAUSE', canvas.width / 2, canvas.height / 2);
    } else if (state.mode === 'GAMEOVER') {
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(state.winner, canvas.width / 2, canvas.height / 2 - 20);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#2aa379';
      ctx.fillText('Appuyez sur Espace pour rejouer', canvas.width / 2, canvas.height / 2 + 22);
    }
  }
}

function loop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
  state.lastTime = timestamp;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (e) => {
  state.keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.mode === 'MENU' || state.mode === 'GAMEOVER') startNewGame();
    else if (state.mode === 'PLAYING') state.mode = 'PAUSED';
    else if (state.mode === 'PAUSED') state.mode = 'PLAYING';
  }
});

window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
});

canvas.addEventListener('click', () => {
  if (state.mode === 'MENU' || state.mode === 'GAMEOVER') startNewGame();
});

muteBtn.addEventListener('click', () => {
  const isMuted = sound.toggleMute();
  muteBtn.textContent = isMuted ? 'Son : OFF' : 'Son : ON';
});

requestAnimationFrame(loop);
