const timeEl = document.getElementById('time');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('start');
const pauseBtn = document.getElementById('pause');
const resetBtn = document.getElementById('reset');

const roomEl = document.getElementById('room-id');
const copyBtn = document.getElementById('copy');

const params = new URLSearchParams(location.search);
let room = params.get('room');
if (!room) {
  room = Math.random().toString(36).slice(2, 8);
  params.set('room', room);
  const newUrl = `${location.pathname}?${params.toString()}`;
  history.replaceState({}, '', newUrl);
}

roomEl.textContent = room;

const wsProtocol = location.protocol === 'https:' ? 'wss' : 'ws';
const ws = new WebSocket(`${wsProtocol}://${location.host}?room=${encodeURIComponent(room)}`);

let running = false;
let baseElapsed = 0;
let lastTick = performance.now();

function format(ms) {
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const centis = Math.floor((total % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function render() {
  const now = performance.now();
  if (running) {
    const delta = now - lastTick;
    baseElapsed += delta;
    lastTick = now;
  } else {
    lastTick = now;
  }
  timeEl.textContent = format(baseElapsed);
  requestAnimationFrame(render);
}

function send(type) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type }));
  }
}

startBtn.addEventListener('click', () => send('start'));
pauseBtn.addEventListener('click', () => send('pause'));
resetBtn.addEventListener('click', () => send('reset'));

copyBtn.addEventListener('click', async () => {
  const link = `${location.origin}/display?room=${encodeURIComponent(room)}`;
  try {
    await navigator.clipboard.writeText(link);
    copyBtn.classList.add('copied');
    copyBtn.querySelector('.copy-text').textContent = 'Copiado';
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.querySelector('.copy-text').textContent = 'Copiar link';
    }, 1500);
  } catch {
    window.prompt('Copia este link:', link);
  }
});

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === 'state') {
    running = msg.running;
    baseElapsed = msg.elapsed;
    lastTick = performance.now();
    statusEl.textContent = running ? 'Corriendo' : 'En pausa';
  }
});

render();
