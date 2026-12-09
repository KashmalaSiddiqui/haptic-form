# Accessible Form Completion With Haptic Guidance — MVP

CS 449/549 HCI · Group 24 (Kashmala Omer Siddiqui, Ayesha Nizam)

A physical **replay button** (NodeMCU ESP8266 + DC180 push button) lets a screen-reader user re-hear and re-feel the last error message. The message is spoken via TalkBack and given as an error-type vibration pattern on an Android phone. The app compares **A: visual-only** with **B: multimodal** error feedback.

```
Button press → NodeMCU (GPIO4 LOW) → Wi-Fi WebSocket {"type":"replay"} → Node.js server
            → WebSocket to the form app in Chrome (Android) → navigator.vibrate(pattern) + aria-live → TalkBack speaks
```

## What is in here

| Path | What it does |
| --- | --- |
| `server.js` | One Node.js server. It hosts the app, relays button presses over WebSocket and saves logs. |
| `public/index.html` | **Participant phone**: only the form, a "please wait" screen and training patterns. Conditions A/B, speech, vibration, replay |
| `public/researcher.html` | **Researcher laptop**: participant setup and counterbalancing, training and pattern test, start/stop trials, live progress, questionnaires (confidence, SUS, NASA-TLX), interview notes |
| `public/shared.js` | Forms, planted errors, vibration patterns and questionnaires, shared by both screens |
| `public/sim.html` | Backup button (simulator). It sends exactly the NodeMCU's message. |
| `firmware/replay_button_nodemcu/` | Arduino sketch for the NodeMCU |
| `logs/` | `P01.jsonl` holds every event; `summary.csv` holds one row per trial (created automatically) |

## Run it (local mode, recommended for the demo)

You need a laptop with Node.js (LTS) and **one Wi-Fi network shared by the laptop, the NodeMCU and the Android phone**. A second phone's hotspot works best; set it to **2.4 GHz** ("Extend compatibility" on many phones).

```bash
npm install
npm start
```

The terminal prints three addresses, for example:

```
Phone app:   http://192.168.43.10:8080/
Simulator:   http://192.168.43.10:8080/sim
NodeMCU:     SERVER_HOST "192.168.43.10", SERVER_PORT 8080
```

1. On the **Android phone**, open the *Participant phone* address in **Chrome**.
2. On the **laptop**, open the *Researcher* address, plus the *Simulator* address as a backup only.
3. Flash the NodeMCU (below). Within a few seconds the researcher page shows **Button: connected**.

## Flash the NodeMCU

1. Wire one button tab to **D2** and the other to **G**. No resistor is needed.
2. In the Arduino IDE, open Boards Manager, install **esp8266 by ESP8266 Community** and select **NodeMCU 1.0 (ESP-12E Module)**. In Library Manager, install **WebSockets** by Markus Sattler.
3. Open `firmware/replay_button_nodemcu/replay_button_nodemcu.ino` and edit `WIFI_SSID`, `WIFI_PASS` and `SERVER_HOST` (the laptop IP printed by `npm start`).
4. Upload. Open the Serial Monitor at 115200 baud and check for `[wifi] ip …`, then `[ws] connected`.
5. The built-in LED stays on while connected and blinks once per press.

If no port appears, install the CH340 USB driver and use a data USB cable, not a charge-only one.

## Run a session

Two screens, linked through the server (same session code, default `LAB1`):

- **Participant phone** (Chrome, Android): `https://<your-app>/`. It shows only the form, a waiting screen and training patterns.
- **Researcher laptop**: `https://<your-app>/researcher`. It runs everything and shows live progress.

1. The participant taps **I am ready** on the phone. This allows vibration.
2. **Researcher, step 1:** type the participant ID (P01, P02, …) and press **Set participant**. The order comes from the 4-group counterbalancing table.
3. **Step 2:** play each pattern (the phone says its name, then vibrates). Then run the 8-trial pattern test, recording the participant's answers (target 80%).
4. **Step 3:** read the script aloud and press **Start trial 1 on phone**. The form starts with the 5 planted mistakes. Watch time, problems left and replays live.
5. After the form, read the questionnaire aloud, record the answers, and press **Save answers**.
6. Repeat for trial 2, then type the interview notes and press **Save notes and finish session**.
7. Logs: `https://<your-app>/logs`. Download them after every session.

**Feedback in condition B:** after Submit, focus moves to the first error. About 400 ms later the message is announced and the error-type pattern vibrates. Fixing a field gives "accepted" and the next problem. The replay button (hardware, the on-screen "Repeat last message", or the F8 key) repeats the last message and pattern. **In condition A**, errors are shown only on screen (thick border, icon and "Error:" text), and replay does nothing, by design.

**Accessibility of the screens:** light background with high-contrast text (WCAG AA or better). Errors never rely on colour alone: there is always a thicker border, an icon and the word "Error". Large text and touch targets, the Atkinson Hyperlegible typeface, and visible focus outlines.

| Error type | Pattern (ms) | Feels like |
| --- | --- | --- |
| Required | 100-80-100 | short-short |
| Format | 400-120-100 | long-short |
| Out of range | 400-150-400 | long-long |
| Mismatch | 100-100-400-100-100 | short-long-short |
| Field accepted | 50 | one tap |
| Submitted | 700 | one long |

## Demo checklist

- [ ] Phone: Chrome, TalkBack on, TalkBack's own vibration **off**, volume up, Do Not Disturb on.
- [ ] Tap **I am ready** on the phone before the demo; Chrome only vibrates after a tap.
- [ ] If TalkBack is off for the audience, tick *Phone also speaks* on the researcher page.
- [ ] Researcher page shows *Phone: connected* and *Button: connected*. If the hardware fails, use the simulator page on the laptop. That is the documented fallback.

## Optional: run online

Deploy this folder to any Node host that supports WebSockets (e.g. Render: build `npm install`, start `npm start`). Open `https://<your-app>/` on the phone. In the firmware, replace `ws.begin(...)` with `ws.beginSSL("<your-app-host>", 443, "/")`. Free hosts sleep and may wipe `logs/`, so download logs after each session.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Dot stays grey | NodeMCU on a different network, 5 GHz Wi-Fi, or wrong `SERVER_HOST`. Check the Serial Monitor. |
| Phone can't open the app | Phone on a different network; laptop firewall blocking port 8080 |
| No vibration | Not Chrome on Android, or the page was not tapped yet |
| TalkBack cuts the message off | Increase `ANNOUNCE_DELAY` in `index.html` |
