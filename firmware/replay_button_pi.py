# Replay button – Raspberry Pi 4 / 5 (no soldering)
# Short press (tap)          -> "short": the phone repeats the last error message + its vibration.
# Long press (hold ~0.8 s)   -> "long":  the phone lists every remaining error and jumps to the first one.
# Wiring: button tab 1 -> GPIO17 (physical pin 11), button tab 2 -> GND (physical pin 9).
#         Female ends of the jumpers push onto the Pi's pins. No resistor needed.
# Setup (once, on Raspberry Pi OS):
#   python3 -m venv --system-site-packages ~/btn
#   ~/btn/bin/pip install websocket-client
# Run:
#   ~/btn/bin/python replay_button_pi.py
# SERVER is the hosted app (wss://…onrender.com) or a laptop on the same Wi-Fi (ws://<ip>:8080).

import json
import threading
from signal import pause

import websocket            # websocket-client
from gpiozero import Button  # preinstalled on Raspberry Pi OS

SERVER = "wss://haptic-form.onrender.com"   # or "ws://<laptop-ip>:8080" for a local server
SESSION = "LAB1"
DEVICE_ID = "pi-01"
BUTTON_GPIO = 17
HOLD_SECONDS = 0.8          # how long counts as a long press

state = {"ws": None, "seq": 0, "held": False}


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


def send_press(kind):
    ws = state["ws"]
    if ws is None:
        print(f"[btn] {kind} press, but not connected")
        return
    state["seq"] += 1
    ws.send(json.dumps({"type": "replay", "press": kind, "deviceId": DEVICE_ID, "session": SESSION, "seq": state["seq"]}))
    print(f"[btn] {kind} press, sent #{state['seq']}")


def pressed():                 # button goes down: we don't know yet if it's short or long
    state["held"] = False


def held():                    # still down after HOLD_SECONDS -> long press (sent right away, while holding)
    state["held"] = True
    send_press("long")


def released():                # let go before HOLD_SECONDS -> short press
    if not state["held"]:
        send_press("short")


button = Button(BUTTON_GPIO, pull_up=True, bounce_time=0.05, hold_time=HOLD_SECONDS)  # internal pull-up + debounce
button.when_pressed = pressed
button.when_held = held
button.when_released = released
print(f"Waiting for presses on GPIO{BUTTON_GPIO}…")
pause()
