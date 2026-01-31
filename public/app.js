const timeEl = document.getElementById('time');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const room = params.get('room') || 'default';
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
