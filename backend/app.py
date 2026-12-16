# GeoPulse backend - Python Flask
# Demo simulator. Replace simulator readings with MQTT/Modbus/PLC data for real deployments.
from flask import Flask, jsonify,render_template
from flask_cors import CORS
from datetime import datetime, timezone
import random
from collections import deque

app = Flask(__name__)
CORS(app)

mode = "normal"
history = deque(maxlen=100)

def make_snapshot():
    config = {
        "normal": {"flow": 18.6, "pressure": [2.8, 2.6, 2.5, 2.4], "health": 92},
        "leak": {"flow": 12.2, "pressure": [2.8, 1.7, 1.5, 1.4], "health": 61},
        "block": {"flow": 5.4, "pressure": [2.8, 3.1, 3.4, 2.9], "health": 68},
    }[mode]
    flow = config["flow"] + (random.uniform(-0.2, 0.2) if mode == "normal" else 0)
    if mode == "leak":
        alerts = [
            {"level": "critical", "title": "Possible leakage pattern Â· Section B",
             "detail": "Pressure drop and flow imbalance detected."},
            {"level": "info", "title": "Recommended action",
             "detail": "Verify the highlighted section with field measurements."}
        ]
    elif mode == "block":
        alerts = [
            {"level": "warning", "title": "Low-flow pattern Â· Section B",
             "detail": "Flow reduction and pressure change suggest a possible restriction."},
            {"level": "info", "title": "Recommended action",
             "detail": "Check valve and pipe condition before maintenance."}
        ]
    else:
        alerts = [
            {"level": "ok", "title": "Network operating normally",
             "detail": "All demo sensor nodes are reporting."},
            {"level": "info", "title": "AI monitoring active",
             "detail": "Pattern analysis is represented using demo data."}
        ]
    stamp = datetime.now(timezone.utc).isoformat()
    reading = {
        "timestamp": stamp, "mode": mode, "sensorsConnected": 5,
        "activeStatus": "ONLINE", "flow": round(flow, 1),
        "pressure": config["pressure"], "temperature": 26.4,
        "turbidity": 1.8, "health": config["health"],
        "leakStatus": "SUSPECTED" if mode == "leak" else "NONE",
        "alerts": alerts
    }
    history.append({"timestamp": stamp, "flow": reading["flow"]})
    return reading

current = make_snapshot()
@app.route("/")
def dashboard():
    return render_template("index.html")

@app.get("/api/health")
def health():
    return jsonify(ok=True, service="GeoPulse API")

@app.get("/api/readings/latest")
def latest():
    return jsonify(current)

@app.get("/api/readings/history")
def readings_history():
    limit = min(max(request.args.get("limit", default=12, type=int), 1), 100)
    return jsonify(list(history)[-limit:])

@app.get("/api/alerts")
def alerts():
    return jsonify(current["alerts"])

@app.post("/api/simulation/mode")
def set_mode():
    global mode, current
    payload = request.get_json(silent=True) or {}
    next_mode = payload.get("mode")
    if next_mode not in ("normal", "leak", "block"):
        return jsonify(error="mode must be normal, leak, or block"), 400
    mode = next_mode
    current = make_snapshot()
    return jsonify(current)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
