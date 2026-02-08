const SERVICES = [
  { id: "api-gateway", tier: "edge" },
  { id: "payments-core", tier: "critical" },
  { id: "auth-service", tier: "critical" },
  { id: "event-stream", tier: "platform" },
  { id: "search-index", tier: "support" }
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function seedService(service) {
  return {
    ...service,
    latencyP95: randomBetween(80, 260),
    errorRate: randomBetween(0.1, 1.3),
    saturation: randomBetween(38, 67),
    throughput: randomBetween(1200, 6800)
  };
}

export function createState() {
  return {
    tick: 0,
    services: SERVICES.map(seedService),
    incidentHistory: []
  };
}

function maybeRaiseIncident(service, state) {
  const thresholdBreach = service.latencyP95 > 420 || service.errorRate > 2.2 || service.saturation > 88;
  if (!thresholdBreach || Math.random() < 0.55) {
    return;
  }

  state.incidentHistory.unshift({
    id: `${service.id}-${Date.now()}`,
    service: service.id,
    severity: service.tier === "critical" ? "SEV2" : "SEV3",
    summary: `Anomaly detected in ${service.id}: p95=${Math.round(service.latencyP95)}ms, error=${service.errorRate.toFixed(2)}%`,
    createdAt: new Date().toISOString()
  });

  state.incidentHistory = state.incidentHistory.slice(0, 25);
}

export function nextSnapshot(state) {
  state.tick += 1;

  state.services = state.services.map((service) => {
    const drift = Math.sin(state.tick / 5) * 12;
    const volatility = service.tier === "critical" ? 26 : 16;

    const next = {
      ...service,
      latencyP95: clamp(service.latencyP95 + randomBetween(-volatility, volatility) + drift * 0.3, 45, 680),
      errorRate: clamp(service.errorRate + randomBetween(-0.35, 0.55), 0.03, 6.8),
      saturation: clamp(service.saturation + randomBetween(-5, 6), 24, 98),
      throughput: clamp(service.throughput + randomBetween(-420, 410), 400, 12000)
    };

    maybeRaiseIncident(next, state);
    return next;
  });

  const reliabilityIndex = Number(
    (
      100 -
      state.services.reduce((penalty, service) => {
        return (
          penalty +
          service.errorRate * 3.6 +
          Math.max(0, (service.latencyP95 - 200) / 18) +
          Math.max(0, (service.saturation - 70) / 3)
        );
      }, 0) /
        state.services.length
    ).toFixed(2)
  );

  return {
    generatedAt: new Date().toISOString(),
    tick: state.tick,
    reliabilityIndex: clamp(reliabilityIndex, 52, 99.9),
    services: state.services,
    incidents: state.incidentHistory.slice(0, 10)
  };
}
