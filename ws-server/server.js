// Streams a simulated metric to every connected client once per second:
// {"time": <epoch ms>, "value": <number>, "metric": "live_load"}
// The value is a slow sine wave plus a random walk, with an occasional spike
// so the panel's anomaly detection has something to find.
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 8765);
const INTERVAL_MS = Number(process.env.INTERVAL_MS || 1000);

const wss = new WebSocketServer({ port: PORT });
let tick = 0;
let drift = 0;

function nextValue() {
  tick += 1;
  drift = Math.max(-10, Math.min(10, drift + (Math.random() - 0.5) * 1.5));
  let value = 50 + 12 * Math.sin(tick / 15) + drift + (Math.random() - 0.5) * 2;
  if (Math.random() < 0.03) {
    value += (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 10);
  }
  return Math.round(value * 100) / 100;
}

setInterval(() => {
  const message = JSON.stringify({ time: Date.now(), value: nextValue(), metric: 'live_load' });
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) {
      client.send(message);
    }
  }
}, INTERVAL_MS);

wss.on('connection', (socket, request) => {
  console.log(`client connected from ${request.socket.remoteAddress}, ${wss.clients.size} open`);
  socket.on('close', () => console.log(`client disconnected, ${wss.clients.size} open`));
});

console.log(`live metrics WebSocket server on ws://0.0.0.0:${PORT}`);
