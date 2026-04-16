const { MeterProvider, PeriodicExportingMetricReader, ExplicitBucketHistogramAggregation } = require('@opentelemetry/sdk-metrics');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME } = require('@opentelemetry/semantic-conventions');

const exporter = new OTLPMetricExporter({
  url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
  headers: {
    'signoz-ingestion-key': process.env.SIGNOZ_TOKEN,
  },
});

const meterProvider = new MeterProvider({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: 'signoz-otel-demo',
  }),
  readers: [
    new PeriodicExportingMetricReader({
      exporter,
      exportIntervalMillis: 5000,
    }),
  ],
  views: [
    {
      instrument: { name: 'http.request.duration.ms' },
      aggregation: new ExplicitBucketHistogramAggregation([10, 25, 50, 100, 200, 500, 1000, 2000]),
    },
  ],
});

const meter = meterProvider.getMeter('signoz-otel-demo');

// Counter — increments each time an error response is sent
const errorCounter = meter.createCounter('http.error.requests.total', {
  description: 'Total number of HTTP error responses',
  unit: '{requests}',
});

// Histogram — records request latency distribution across defined buckets
const requestLatency = meter.createHistogram('http.request.duration.ms', {
  description: 'HTTP request latency in milliseconds',
  unit: 'ms',
});

// Gauge — reflects the current number of items in a user's cart at export time
const cartItemsGauge = meter.createObservableGauge('cart.items.current', {
  description: "Current number of items in a user's cart",
  unit: '{items}',
});

let currentCartItems = 0;
let currentCartAttrs = { 'user.id': 'user-42', 'session.id': 'sess-demo' };

cartItemsGauge.addCallback((result) => {
  result.observe(currentCartItems, currentCartAttrs);
});

module.exports = {
  errorCounter,
  requestLatency,
  setCartItems: (n, attrs) => {
    currentCartItems = n;
    if (attrs) currentCartAttrs = attrs;
  },
};
