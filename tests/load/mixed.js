/**
 * Official k6 mixed-workload load test for Nachee Events (P09-T02, GATE-01, GATE-03).
 *
 * Ramp profile:
 *   1. Warmup & 100 concurrent learners (planning baseline)
 *   2. 200 concurrent learners (launch peak target)
 *   3. Brief 300-VU stress spike (headroom & OOM safety check on Render Starter 512 MB)
 *
 * Usage (staging / local):
 *   k6 run -e BASE_URL="http://127.0.0.1:3000" tests/load/mixed.js
 *
 * NOTE: Never run sustained load against Neon Free or Upstash Free production instances
 * without explicit budget sign-off. Use local Docker or an isolated staging environment.
 */

import { check, sleep } from "k6";
import http from "k6/http";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3000";

export const options = {
	scenarios: {
		mixed_launch_load: {
			executor: "ramping-vus",
			startVUs: 10,
			stages: [
				{ duration: "30s", target: 100 }, // Ramp to 100 concurrent learners
				{ duration: "1m", target: 100 }, // Sustain 100 VUs
				{ duration: "30s", target: 200 }, // Ramp to 200 concurrent learners
				{ duration: "1m", target: 200 }, // Sustain 200 VUs
				{ duration: "20s", target: 300 }, // Stress spike (headroom test)
				{ duration: "20s", target: 0 }, // Graceful ramp down
			],
			gracefulRampDown: "10s",
		},
	},
	thresholds: {
		http_req_failed: ["rate<0.01"], // < 1% errors (NFR-01, GATE-01)
		http_req_duration: ["p(95)<500"], // Warm p95 < 500ms (NFR-01, GATE-01)
	},
};

export default function () {
	const roll = Math.random();

	if (roll < 0.2) {
		// 20% — Public CMS bootstrap (nav, settings, categories)
		const res = http.get(`${BASE_URL}/v1/public/bootstrap`);
		check(res, { "bootstrap 200": (r) => r.status === 200 });
	} else if (roll < 0.35) {
		// 15% — Public Service categories
		const res = http.get(`${BASE_URL}/v1/public/services`);
		check(res, { "services 200": (r) => r.status === 200 });
	} else if (roll < 0.55) {
		// 20% — Courses & Cohorts catalog
		const res = http.get(`${BASE_URL}/v1/courses`);
		check(res, { "courses 200": (r) => r.status === 200 });
	} else if (roll < 0.75) {
		// 20% — Public Events catalog
		const res = http.get(`${BASE_URL}/v1/events`);
		check(res, { "events 200": (r) => r.status === 200 });
	} else if (roll < 0.88) {
		// 13% — Public Works & Gallery
		const res = http.get(`${BASE_URL}/v1/public/works`);
		check(res, { "works 200": (r) => r.status === 200 });
	} else {
		// 12% — Health liveness probe (strictly zero DB/Redis wakeups)
		const res = http.get(`${BASE_URL}/v1/health/live`);
		check(res, {
			"health live 200": (r) => r.status === 200,
			"no db checked": (r) => r.json("dbChecked") === false,
		});
	}

	// Realistic learner think time (0.5s – 1.5s)
	sleep(0.5 + Math.random());
}
