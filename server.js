// Haptic Form – relay server, app host and logger
// Run:  npm install  then  npm start
// Serves:  /        the form app (open on the Android phone)
//          /sim     fake button (backup for the NodeMCU)
//          /logs    list of saved logs
// WebSocket on the same address: the NodeMCU and the app both connect here.

const express = require("express");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const LOG_DIR = path.join(__dirname, "logs");
fs.mkdirSync(LOG_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/sim", (_, res) => res.sendFile(path.join(__dirname, "public", "sim.html")));
app.get("/health", (_, res) => res.json({ ok: true, sessions: Object.keys(sessions) }));

const SUMMARY_COLS = ["pid", "trial", "condition", "form", "errors_encountered", "errors_recovered", "recovery_rate",
  "submit_attempts", "replays_device", "replays_screen", "mean_time_to_fix_s", "completion_time_s", "timed_out",
  "confidence", "sus_score", "tlx_raw", "tlx_mental", "tlx_physical", "tlx_temporal", "tlx_performance", "tlx_effort",
  "tlx_frustration", "recognition_correct", "recognition_total"];
const validId = p => typeof p === "string" && /^[A-Za-z0-9_-]{1,20}$/.test(p);

// Logging: events appended per participant, one summary row per trial
app.post("/log", (req, res) => {
  const { participant, events = [], summary } = req.body || {};
  if (!validId(participant)) return res.status(400).json({ ok: false, error: "bad participant id" });
  if (events.length) {
    fs.appendFileSync(path.join(LOG_DIR, `${participant}.jsonl`),
      events.map(e => JSON.stringify(e)).join("\n") + "\n");
  }
  if (summary) {
    const file = path.join(LOG_DIR, "summary.csv");
    const keys = SUMMARY_COLS;
    if (!fs.existsSync(file)) fs.writeFileSync(file, keys.join(",") + "\n");
    fs.appendFileSync(file, keys.map(k => `"${String(summary[k] ?? "").replace(/"/g, '""')}"`).join(",") + "\n");
  }
  res.json({ ok: true });
});
app.get("/logs", (_, res) => {
  const files = fs.readdirSync(LOG_DIR).filter(f => /\.(jsonl|csv)$/.test(f));
  res.send(`<h1>Logs</h1><ul>${files.map(f => `<li><a href="/logs/${f}">${f}</a></li>`).join("")}</ul>`);
});
app.get("/logs/:file", (req, res) => {
  const f = req.params.file;
  if (!/^[A-Za-z0-9_-]+\.(jsonl|csv)$/.test(f)) return res.status(400).end();
  const p = path.join(LOG_DIR, f);
  if (!fs.existsSync(p)) return res.status(404).end();
  res.download(p);
});

// WebSocket relay
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const sessions = {}; // code -> { apps:Set, devices:Set }

function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function status(code) {
  const s = sessions[code]; if (!s) return;
  const devices = [...s.devices].map(d => d.deviceId);
  s.apps.forEach(a => send(a, { type: "device_status", connected: devices.length > 0, devices }));
}

wss.on("connection", ws => {
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  ws.on("message", raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === "ping") return send(ws, { type: "pong", t: Date.now() });

    if (msg.type === "hello" && (msg.role === "app" || msg.role === "device") && typeof msg.session === "string") {
      ws.role = msg.role; ws.session = msg.session.slice(0, 20); ws.deviceId = String(msg.deviceId || "device").slice(0, 30);
      const s = (sessions[ws.session] ??= { apps: new Set(), devices: new Set() });
      (ws.role === "device" ? s.devices : s.apps).add(ws);
      console.log(`[hello] ${ws.role} ${ws.role === "device" ? ws.deviceId + " " : ""}joined session ${ws.session}`);
      return status(ws.session);
    }

    if (msg.type === "replay" && ws.role === "device") {
      const s = sessions[ws.session]; if (!s) return;
      const out = { type: "replay", seq: msg.seq, deviceId: ws.deviceId, receivedAt: Date.now() };
      s.apps.forEach(a => send(a, out));
      send(ws, { type: "ack", seq: msg.seq });
      console.log(`[press] ${ws.deviceId} seq ${msg.seq} -> ${s.apps.size} app(s)`);
    }
  });
  ws.on("close", () => {
    const s = sessions[ws.session]; if (!s) return;
    s.apps.delete(ws); s.devices.delete(ws);
    if (ws.role === "device") console.log(`[bye] ${ws.deviceId} left session ${ws.session}`);
    status(ws.session);
  });
});

// Drop dead connections (e.g. NodeMCU unplugged) so the status dot goes grey
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false; ws.ping();
  });
}, 10000);

server.listen(PORT, () => {
  const ips = Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === "IPv4" && !i.internal).map(i => i.address);
  console.log(`\nHaptic Form server running on port ${PORT}`);
  ips.forEach(ip => {
    console.log(`  Phone app:   http://${ip}:${PORT}/`);
    console.log(`  Simulator:   http://${ip}:${PORT}/sim`);
    console.log(`  NodeMCU:     SERVER_HOST "${ip}", SERVER_PORT ${PORT}`);
  });
  console.log("");
});
