# Replay button – Raspberry Pi 4 / 5 (no soldering)
# Wiring: button tab 1 -> GPIO17 (physical pin 11), button tab 2 -> GND (physical pin 9).
#         Female ends of the jumpers push onto the Pi's pins. No resistor needed.
# Setup (once, on Raspberry Pi OS):
#   python3 -m venv --system-site-packages ~/btn
#   ~/btn/bin/pip install websocket-client
# Run:
#   ~/btn/bin/python replay_button_pi.py
# The Pi must be on the same Wi-Fi as the laptop running `npm start`.

import json
import threading
from signal import pause

import websocket            # websocket-client
from gpiozero import Button  # preinstalled on Raspberry Pi OS

SERVER = "ws://192.168.43.10:8080"   # laptop IP printed by `npm start`
SESSION = "LAB1"
DEVICE_ID = "pi-01"
BUTTON_GPIO = 17

state = {"ws": None, "seq": 0}


def on_open(ws):
    state["ws"] = ws
    ws.send(json.dumps({"type": "hello", "role": "device", "deviceId": DEVICE_ID, "session": SESSION}))
    print("[ws] connected")


def on_close(ws, *args):
    state["ws"] = None
    print("[ws] disconnected, retrying")


def on_message(ws, msg):
    print("[ws]", msg)   # ack from server


app = websocket.WebSocketApp(SERVER, on_open=on_open, on_close=on_close, on_message=on_message)
# run_forever answers the server's keep-alive pings and reconnects every 2 s if the link drops
threading.Thread(target=lambda: app.run_forever(reconnect=2), daemon=True).start()


def pressed():
    ws = state["ws"]
    if ws is None:
        print("[btn] pressed, but not connected")
        return
    state["seq"] += 1
    ws.send(json.dumps({"type": "replay", "deviceId": DEVICE_ID, "session": SESSION, "seq": state["seq"]}))
    print(f"[btn] pressed, sent replay #{state['seq']}")


button = Button(BUTTON_GPIO, pull_up=True, bounce_time=0.05)  # internal pull-up + debounce
button.when_pressed = pressed
print(f"Waiting for presses on GPIO{BUTTON_GPIO}…")
pause()
