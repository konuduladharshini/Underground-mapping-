// GeoPulse frontend API adapter.
// Include this script AFTER the existing dashboard script, or paste the functions into it.
// Change API_BASE if your backend runs on another host/port.
const API_BASE = window.location.origin; // Flask option: change to http://localhost:5000

async function apiGet(path) {
  const response = await fetch(`${API_BASE}${path}`);
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  return response.json();
}

function renderGeoPulse(data) {
  const byId = id => document.getElementById(id);
  byId("sensorCount").textContent = `${data.sensorsConnected} / 5`;
  byId("activeStatus").textContent = data.activeStatus;
  byId("leakStatus").textContent = data.leakStatus;
  byId("leakStatus").className = "metric-value " + (data.leakStatus === "SUSPECTED" ? "bad" : "good");
  byId("leakFoot").textContent = data.leakStatus === "SUSPECTED" ? "Section B Â· suspected alert" : "No suspected leak";
  byId("flowValue").innerHTML = `${Number(data.flow).toFixed(1)} <span style="font-size:14px;color:var(--muted)">L/min</span>`;
  byId("flowSmall").textContent = Number(data.flow).toFixed(1);
  byId("healthValue").innerHTML = `${data.health}<span style="font-size:14px;color:var(--muted)">/100</span>`;
  byId("ringText").textContent = `${data.health}%`;
  byId("healthRing").style.background = `conic-gradient(${data.health < 75 ? "var(--amber)" : "var(--green)"} 0 ${data.health}%,#26394d ${data.health}% 100%)`;
  byId("healthLabel").textContent = data.health < 75 ? "Attention required" : "Healthy";
  byId("healthLabel").className = data.health < 75 ? "warn" : "good";
  byId("p1").textContent = `${data.pressure[0]} bar`;
  byId("p2").textContent = `${data.pressure[1]} bar`;
  byId("p3").textContent = `${data.pressure[2]} bar`;
  byId("p4").textContent = `${data.pressure[3]} bar`;
  byId("mainPipe").className = "pipe" + (data.mode === "leak" ? " alert" : "");
  byId("node2").className = "node n2" + (data.mode !== "normal" ? " alert" : "");
  byId("mapStatus").textContent = data.mode === "leak" ? "ANOMALY Â· SECTION B" :
    data.mode === "block" ? "LOW FLOW Â· CHECK SECTION B" : "ALL SECTIONS NORMAL";
  byId("healthHint").textContent = data.mode === "leak" ? "Pressure/flow pattern suggests a possible leak." :
    data.mode === "block" ? "Flow reduction suggests a possible restriction." : "No unusual pattern in demo data.";
  setAlerts(data.alerts.map(a => [a.level === "critical" || a.level === "warning", a.title, a.detail]));
}

async function refreshGeoPulse() {
  try {
    const data = await apiGet("/api/readings/latest");
    renderGeoPulse(data);
    byId("connection").textContent = "API CONNECTED";
  } catch (error) {
    byId("connection").textContent = "API OFFLINE";
    console.error(error);
  }
}

// Replace the existing simulate(m) function with this API-backed version.
async function simulate(m) {
  try {
    const response = await fetch(`${API_BASE}/api/simulation/mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: m })
    });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    renderGeoPulse(await response.json());
  } catch (error) {
    console.error(error);
    alert("Backend connection failed. Check that the server is running.");
  }
}

refreshGeoPulse();
setInterval(refreshGeoPulse, 4000);
