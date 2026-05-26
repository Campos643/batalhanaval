/* ═══════════════════════════════════════════════════
   BATALHA NAVAL — script.js
   Lógica do jogo, áudio e eventos
═══════════════════════════════════════════════════ */

const GRID = 5;
const MAX  = 8;

let shipR, shipC, left, used, over;
let soundOn = true;

/* ── ÁUDIO ────────────────────────────────────────── */

let ac;

function getAC() {
  return ac || (ac = new (window.AudioContext || window.webkitAudioContext)());
}

function tone(freq, type, vol, dur, delay = 0) {
  if (!soundOn) return;
  try {
    const a   = getAC();
    const now = a.currentTime + delay;
    const o   = a.createOscillator();
    const g   = a.createGain();
    o.type           = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(now);
    o.stop(now + dur);
  } catch (e) {}
}

function noise(vol, dur) {
  if (!soundOn) return;
  try {
    const a   = getAC();
    const len = a.sampleRate * dur;
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    }
    const src = a.createBufferSource();
    const g   = a.createGain();
    src.buffer  = buf;
    g.gain.value = vol;
    src.connect(g);
    g.connect(a.destination);
    src.start();
  } catch (e) {}
}

const sounds = {
  click:     () => { tone(600, 'sine', 0.08, 0.1); },
  miss:      () => { tone(280, 'sine', 0.06, 0.35); tone(180, 'sine', 0.04, 0.3, 0.1); },
  near:      () => { [0, 0.12, 0.24].forEach((d, i) => tone(440 + i * 120, 'square', 0.05, 0.12, d)); },
  explosion: () => { noise(0.4, 0.5); tone(70, 'sawtooth', 0.3, 0.4); },
  win:       () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 'triangle', 0.1, 0.35, i * 0.14)); },
  lose:      () => { [300, 240, 180, 130].forEach((f, i) => tone(f, 'sawtooth', 0.08, 0.4, i * 0.18)); },
};

/* ── INICIALIZAÇÃO ────────────────────────────────── */

function init() {
  shipR = Math.floor(Math.random() * GRID);
  shipC = Math.floor(Math.random() * GRID);
  left  = MAX;
  used  = 0;
  over  = false;

  buildGrid();
  updateStatus();
  setMsg('Sistema pronto. Selecione uma coordenada.', '', 'sys');
  document.getElementById('overlay').classList.remove('active', 'win', 'lose');
}

/* ── CONSTRUÇÃO DA GRADE ──────────────────────────── */

function buildGrid() {
  const g = document.getElementById('battle-grid');
  g.innerHTML = '';

  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const el      = document.createElement('div');
      el.className  = 'cell';
      el.dataset.r  = r;
      el.dataset.c  = c;
      el.addEventListener('click', () => fire(r, c, el));
      g.appendChild(el);
    }
  }
}

/* ── DISPARO ──────────────────────────────────────── */

function fire(r, c, el) {
  if (over || el.classList.contains('revealed')) return;

  el.classList.add('revealed');
  sounds.click();
  left--;
  used++;

  const coord = String.fromCharCode(65 + r) + (c + 1);
  const dist  = Math.max(Math.abs(r - shipR), Math.abs(c - shipC));

  if (dist === 0) {
    el.classList.add('hit');
    sounds.explosion();
    setMsg('💥 Navio Afundado! Alvo neutralizado.', coord, 'hit');
    updateStatus();
    setTimeout(() => endGame(true), 700);

  } else if (dist === 1) {
    el.classList.add('near');
    sounds.near();
    setMsg('⚠ Ondas Fortes! O alvo está muito próximo.', coord, 'near');
    updateStatus();
    if (left <= 0) setTimeout(() => endGame(false), 400);

  } else {
    el.classList.add('miss');
    sounds.miss();
    setMsg('💧 Águas Calmas. Nada detectado aqui.', coord, 'miss');
    updateStatus();
    if (left <= 0) setTimeout(() => endGame(false), 400);
  }
}

/* ── ATUALIZAÇÃO DO STATUS ────────────────────────── */

function updateStatus() {
  const t = document.getElementById('torpedos');
  t.textContent = left;
  t.className   = 'stat-val' + (left <= 2 ? ' danger' : left <= 4 ? ' warn' : '');

  document.getElementById('disparos').textContent = used;
  document.getElementById('precisao').textContent = used ? Math.round(100 / used) + '%' : '—';
}

/* ── MENSAGEM DO SISTEMA ──────────────────────────── */

function setMsg(text, coord, type) {
  const area = document.getElementById('message-area');
  const mt   = document.getElementById('msg-text');
  const mc   = document.getElementById('msg-coord');

  mt.style.opacity = '0';

  setTimeout(() => {
    mt.textContent   = text;
    mc.textContent   = coord ? `COORD: ${coord}` : '';
    area.className   = `t-${type}`;
    mt.style.opacity = '1';
  }, 100);
}

/* ── FIM DE JOGO ──────────────────────────────────── */

function endGame(won) {
  over = true;

  if (!won) {
    document.querySelectorAll('.cell').forEach(el => {
      if (+el.dataset.r === shipR && +el.dataset.c === shipC && !el.classList.contains('hit')) {
        el.classList.add('revealed', 'ship-reveal');
      }
    });
    sounds.lose();
    setMsg(`Missão falhou. Navio estava em ${String.fromCharCode(65 + shipR)}${shipC + 1}.`, '', 'hit');
  } else {
    sounds.win();
  }

  setTimeout(() => {
    const ov = document.getElementById('overlay');
    ov.classList.add('active', won ? 'win' : 'lose');

    document.getElementById('ov-emoji').textContent = won ? '💥' : '🌊';
    document.getElementById('ov-title').textContent = won ? 'ALVO DESTRUÍDO' : 'MISSÃO FALHOU';
    document.getElementById('ov-sub').textContent   = won
      ? `Navio afundado em ${used} disparo${used !== 1 ? 's' : ''}. Excelente trabalho.`
      : `O navio escapou das profundezas. Tente novamente.`;

    document.getElementById('ov-shots').textContent = used;
    document.getElementById('ov-left').textContent  = left;
  }, 900);
}

/* ── EVENTOS ──────────────────────────────────────── */

document.getElementById('btn-restart').addEventListener('click', () => {
  sounds.click();
  init();
});

document.getElementById('btn-again').addEventListener('click', () => {
  sounds.click();
  init();
});

document.getElementById('btn-sound').addEventListener('click', () => {
  soundOn = !soundOn;
  document.getElementById('btn-sound').textContent = soundOn ? '🔊' : '🔇';
});

/* ── INICIAR ──────────────────────────────────────── */

init();
