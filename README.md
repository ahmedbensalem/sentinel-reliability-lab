# Sentinel Reliability Lab

A synthetic SRE control tower that streams live service telemetry and incident alerts.

## Highlights

- Server-Sent Events (`/api/stream`) for near-real-time UI updates.
- Service-level metrics: latency, error rate, saturation, throughput.
- Synthetic incident generation based on threshold breaches.
- Reliability index rollup for executive visibility.

## Run

```bash
npm start
# open http://localhost:8084
```

## API

- `GET /health`
- `GET /api/snapshot`
- `GET /api/incidents`
- `GET /api/stream` (SSE)

## Why it matters

This project demonstrates practical reliability engineering patterns: telemetry modeling, alert surfaces, and real-time operational UX.
