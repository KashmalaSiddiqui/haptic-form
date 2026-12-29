# Accessible Form Completion With Haptic Guidance — MVP

CS 449/549 HCI · Group 24 (Kashmala Omer Siddiqui, Ayesha Nizam)

A physical **replay button** (Raspberry Pi 4 + DC180 push button) lets a screen-reader user re-hear and re-feel the last error message. The message is spoken via TalkBack and given as an error-type vibration pattern on an Android phone. The study compares **A: a standard screen-reader-accessible form** (focus moves to the error and TalkBack announces it) with **B: A + error-type vibration + the physical replay button**. Short press = repeat the last message; long press (0.8 s or more) = list every remaining problem and jump to the first one. It is a preliminary evaluation under simulated visual restriction.

```
Button press → Raspberry Pi 4 → Wi-Fi WebSocket {"type":"replay","press":"short"|"long"} → Node.js server
            → WebSocket to the form app in Chrome (Android) → navigator.vibrate(pattern) + aria-live → TalkBack speaks
```

## What is in here

| Path | What it does |
| --- | --- |
| `server.js` | One Node.js server. It hosts the app, relays button presses over WebSocket and saves logs. |
| `public/index.html` | **Participant phone**: only the form, a "please wait" screen and training patterns. Conditions A/B, speech, vibration, replay |
| `public/researcher.html` | **Researcher laptop**: participant setup and counterbalancing, training and pattern test, start/stop trials, live progress, questionnaires (confidence, SUS, NASA-TLX), interview notes |
| `public/shared.js` | Forms, planted errors, vibration patterns and questionnaires, shared by both screens |
| `public/sim.html` | Backup button (simulator). It sends exactly the Raspberry Pi's message (tap = short, hold = long). |
| `firmware/replay_button_pi.py` | **Button script used in the study** (Raspberry Pi 4, GPIO17 + GND) |
| `firmware/replay_button_nodemcu/` | Earlier NodeMCU sketch, **not used** (no long press) |
| `logs/` | Server backup copy only: `P01.jsonl` (events) and `summary.csv` (one row per trial). Wiped when Render restarts. |

## Run it (local mode, recommended for the demo)

You need a laptop with Node.js (LTS) and **one Wi-Fi network shared by the laptop, the Raspberry Pi 4 and the Android phone**.

```bash
npm install
npm start
```

The terminal prints three addresses, for example:

```
Phone app:   http://192.168.43.10:8080/
Simulator:   http://192.168.43.10:8080/sim
Pi:     SERVER_HOST "192.168.43.10", SERVER_PORT 8080
```

1. On the **Android phone**, open the *Participant phone* address in **Chrome**.
2. On the **laptop**, open the *Researcher* address, plus the *Simulator* address as a backup only.
3. Flash the Pi (below). Within a few seconds the researcher page shows **Button: connected**.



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
7. **Results** are saved on the researcher laptop (see below). The server copy at `https://<your-app>/logs?key=<LOGS_KEY>` is only a backup: download it, then press *Delete all logs from the server*.

## Pause, reload and restart

- **Pause / Resume** (trial card): the phone shows "Paused" and the timer stops; pause time is not counted.
- **Phone reloaded or Chrome went back:** open the participant page again and tap **Continue**. The form comes back with the typed answers, remaining errors and elapsed time (logged as `restored`).
- **Restart trial:** only if the phone lost the trial completely. The lost attempt stays in the events log.
- **Speech:** sessions use the phone's own speech (*Phone speaks the messages*, on by default) with TalkBack off. Both conditions hear the same messages.

## Results on the researcher laptop

Use **Chrome or Edge** on the laptop. Once per session press **Choose results folder** and pick (or create) a folder called `results`. After that, every step saves automatically:

```
results/
├── all_trials.csv                 one row per trial, all participants (use this for the analysis)
├── P01/
│   ├── summary.csv                this participant's 2 trials: performance + every questionnaire answer
│   ├── trial1_condB_form1_questionnaire.csv   every item: confidence, SUS 1–10, NASA-TLX 6 scales, with question text
│   ├── trial2_condA_form2_questionnaire.csv
│   ├── recognition_test.csv       the 8 patterns played and the answers
│   ├── events.csv                 every logged event with timestamps
│   ├── interview_notes.txt
│   └── session.json               everything above in one file
└── P02/ …
```

Trial results are saved as soon as a form ends, before the questionnaire. A copy is also kept in the browser, so a page refresh loses nothing (setting the same ID again asks whether to continue). Without the folder (other browsers), **Save results now** downloads the same files, named `P01_summary.csv` and so on.

**Feedback in condition B:** after Submit, focus moves to the first error. About 400 ms later the message is announced and the error-type pattern vibrates. Fixing a field gives "accepted" and the next problem. The replay button (hardware, the on-screen "Repeat last message", or the F8 key) repeats the last message and pattern. **In condition A**, focus also moves to the first error and the same message is announced by TalkBack, but there is no vibration and the button does nothing (presses are still logged), by design.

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

Deploy this folder to any Node host that supports WebSockets (e.g. Render: build `npm install`, start `npm start`). Open `https://<your-app>/` on the phone. Set the environment variable `LOGS_KEY` (any password) so `/logs` needs `?key=…`. In `firmware/replay_button_pi.py` set `SERVER = "wss://<your-app-host>"`. Free hosts sleep and wipe `logs/`, which is why the researcher laptop keeps the results.

