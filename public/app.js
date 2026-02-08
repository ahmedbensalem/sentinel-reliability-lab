const serviceGrid = document.getElementById("serviceGrid");
const incidentList = document.getElementById("incidentList");
const reliabilityIndexEl = document.getElementById("reliabilityIndex");
const generatedAtEl = document.getElementById("generatedAt");
const serviceTemplate = document.getElementById("serviceTemplate");
const latencyCanvas = document.getElementById("latencyCanvas");

const history = [];

function colorFor(value, thresholds) {
  if (value >= thresholds.bad) {
    return "bad";
  }
  if (value >= thresholds.warn) {
    return "warn";
  }
  return "good";
}

function renderServices(services) {
  serviceGrid.innerHTML = "";

  services.forEach((service) => {
    const node = serviceTemplate.content.cloneNode(true);
    node.querySelector("h3").textContent = service.id;
    node.querySelector(".tier").textContent = service.tier;

    const latency = node.querySelector(".latency");
    latency.textContent = `${Math.round(service.latencyP95)} ms`;
    latency.className = `latency ${colorFor(service.latencyP95, { warn: 260, bad: 420 })}`;

    const errors = node.querySelector(".errors");
    errors.textContent = `${service.errorRate.toFixed(2)}%`;
    errors.className = `errors ${colorFor(service.errorRate, { warn: 1.4, bad: 2.2 })}`;

    const saturation = node.querySelector(".saturation");
    saturation.textContent = `${Math.round(service.saturation)}%`;
    saturation.className = `saturation ${colorFor(service.saturation, { warn: 75, bad: 88 })}`;

    node.querySelector(".throughput").textContent = `${Math.round(service.throughput)} rps`;

    serviceGrid.append(node);
  });
}

function renderIncidents(incidents) {
  incidentList.innerHTML = "";

  if (!incidents.length) {
    const li = document.createElement("li");
    li.textContent = "No active synthetic incidents in the current window.";
    incidentList.append(li);
    return;
  }

  incidents.forEach((incident) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div><span class="sev">${incident.severity}</span>${incident.service}</div>
      <div>${incident.summary}</div>
      <small>${new Date(incident.createdAt).toLocaleString()}</small>
    `;
    incidentList.append(li);
  });
}

function drawLatencyHistory(services) {
  const ctx = latencyCanvas.getContext("2d");
  const width = latencyCanvas.width;
  const height = latencyCanvas.height;
  const padding = 36;

  history.push(
    services.reduce((sum, service) => sum + service.latencyP95, 0) / services.length
  );

  if (history.length > 28) {
    history.shift();
  }

  const max = Math.max(...history, 200);
  const min = Math.min(...history, 60);
  const range = max - min || 1;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(7,9,15,0.9)";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  for (let i = 0; i < 4; i += 1) {
    const y = padding + ((height - padding * 2) / 3) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#63e2b7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  history.forEach((value, index) => {
    const x = padding + (index * (width - padding * 2)) / Math.max(1, history.length - 1);
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  ctx.fillStyle = "#9ba9d0";
  ctx.font = "12px Manrope";
  ctx.fillText("Average p95 latency (ms)", 12, 18);
}

function render(snapshot) {
  reliabilityIndexEl.textContent = `${snapshot.reliabilityIndex.toFixed(2)}%`;
  generatedAtEl.textContent = new Date(snapshot.generatedAt).toLocaleTimeString();
  renderServices(snapshot.services);
  renderIncidents(snapshot.incidents);
  drawLatencyHistory(snapshot.services);
}

async function bootstrap() {
  const initial = await fetch("/api/snapshot").then((res) => res.json());
  render(initial);

  const stream = new EventSource("/api/stream");
  stream.onmessage = (event) => {
    const snapshot = JSON.parse(event.data);
    render(snapshot);
  };
}

bootstrap();
