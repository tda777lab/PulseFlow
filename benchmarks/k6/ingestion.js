import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const baseUrl = (__ENV.BASE_URL || 'http://10.0.1.10').replace(/\/$/, '');
const batchSize = Number(__ENV.BATCH_SIZE || 100);
const rate = Number(__ENV.RPS || 100);
const errors = new Counter('ingestion_errors');

export const options = {
    scenarios: {
        ingestion: {
            executor: 'constant-arrival-rate',
            rate,
            timeUnit: '1s',
            duration: __ENV.DURATION || '60s',
            preAllocatedVUs: rate,
            maxVUs: rate * 2,
        },
    },
};

export default function () {
    const records = Array.from({ length: batchSize }, () => JSON.stringify({
        eventId: crypto.randomUUID(),
        type: 'ingestion.benchmark',
        source: 'k6-ingestion',
        occurredAt: new Date().toISOString(),
        payload: {},
    }));

    const response = http.post(`${baseUrl}/api/events`, `${records.join('\n')}\n`, {
        headers: { 'Content-Type': 'application/x-ndjson' },
    });
    const accepted = check(response, { 'status is 202': (result) => result.status === 202 });
    errors.add(accepted ? 0 : 1);
}

export function handleSummary(data) {
    const latency = data.metrics.http_req_duration?.values;
    return {
        stdout: `\nRequests: ${data.metrics.http_reqs?.values.count ?? 0}\n`
            + `HTTP latency (ms): avg=${latency?.avg?.toFixed(2) ?? 'n/a'} p95=${latency?.['p(95)']?.toFixed(2) ?? 'n/a'}\n`
            + `Errors (non-202): ${data.metrics.ingestion_errors?.values.count ?? 0}\n`
            + `Dropped iterations: ${data.metrics.dropped_iterations?.values.count ?? 0}\n`,
    };
}
