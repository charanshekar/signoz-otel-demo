require('dotenv').config();
const express = require('express');
const { errorCounter, requestLatency, setCartItems } = require('./metrics');

const app = express();
app.use(express.json());

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// GET /health — liveness check, no metrics recorded
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// GET /success — records actual request latency with artificial delay (Histogram)
app.get('/success', async (req, res) => {
  const start = Date.now();
  const delay = Math.floor(Math.random() * 351) + 50; // 50–400ms
  await sleep(delay);
  const latency = Date.now() - start;

  requestLatency.record(latency, {
    'http.method': 'GET',
    'http.route': '/success',
    'http.status_code': 200,
  });

  res.json({ message: 'Request successful', latency_ms: latency });
});

// GET /error — simulates a 500 error, increments error counter (Counter)
app.get('/error', (req, res) => {
  errorCounter.add(1, {
    'http.method': 'GET',
    'http.route': '/error',
    'http.status_code': 500,
  });

  res.status(500).json({ error: 'Simulated server error', status: 500 });
});

// GET /cart — simulates cart fluctuation, updates observable gauge (Gauge)
app.get('/cart', (req, res) => {
  const items = Math.floor(Math.random() * 13); // 0–12
  setCartItems(items, { 'user.id': 'user-42', 'session.id': 'sess-demo' });

  res.json({ user: 'user-42', cart_items: items });
});

// GET /load — fires /success, /error, /cart 10 times each to bulk-populate metrics
app.get('/load', async (req, res) => {
  const base = `http://localhost:${PORT}`;
  const routes = ['/success', '/error', '/cart'];

  for (const route of routes) {
    for (let i = 0; i < 10; i++) {
      await fetch(`${base}${route}`).catch(() => {});
    }
  }

  res.json({ message: 'Load complete', calls_per_route: 10, routes });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Exporting metrics to: ${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}`);
  console.log('\nRoutes:');
  console.log('  GET /health   — health check');
  console.log('  GET /success  — latency histogram');
  console.log('  GET /error    — error counter');
  console.log('  GET /cart     — cart items gauge');
  console.log('  GET /load     — bulk load (10x each route)');
});
