# signoz-otel-metrics

A minimal Node.js app that sends OpenTelemetry metrics (Counter, Histogram, Gauge) to SigNoz Cloud.

## Prerequisites

- Requires Node 18+. If someone runs Node 16 it'll silently fail.
- A [SigNoz Cloud](https://signoz.io/teams/) account (free tier works)

## Setup

```bash
git clone <your-repo-url>
cd signoz-otel-metrics
npm install
cp .env.example .env
```

Open `.env` and fill in your values:

```
OTEL_EXPORTER_OTLP_ENDPOINT=https://ingest.<region>.signoz.cloud:443/v1/metrics
SIGNOZ_TOKEN=<your-ingestion-key>
```

Find your ingestion key in SigNoz Cloud → **Settings → Ingestion Settings**.

```bash
npm start
```

## Endpoints

| Route | Metric Type | Metric Name | What it tracks |
|---|---|---|---|
| `GET /success` | Histogram | `http.request.duration.ms` | Request latency with 50–400ms artificial delay |
| `GET /error` | Counter | `http.error.requests.total` | Cumulative count of simulated 500 errors |
| `GET /cart` | Gauge | `cart.items.current` | Current cart item count (0–12, random) |
| `GET /health` | — | — | Health check, no metrics |
| `GET /load` | — | — | Fires all 3 metric routes 10× to bulk-populate data |

## Generating metrics quickly

Hit `/load` once to send 30 data points across all metric types:

```bash
curl http://localhost:3000/load
# or
npm run load-test
```

## Verifying in SigNoz

1. Open SigNoz Cloud → **Metrics Explorer**
2. Search for any of the metric names below
3. You should see data within ~10 seconds of the first request

## Metric names reference

| Metric | Name |
|---|---|
| Error counter | `http.error.requests.total` |
| Request latency | `http.request.duration.ms` |
| Cart items | `cart.items.current` |
