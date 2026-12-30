/**
 * Local High-Concurrency Load Benchmark Runner (P09-T02, GATE-01, GATE-03)
 *
 * Runs directly with Bun when the external `k6` binary is not installed locally.
 * Executes realistic concurrent virtual users (100 VUs, 200 VUs, 300 VU stress spike)
 * against a live local NestJS API process and measures:
 *   - Request throughput (req/s)
 *   - Latency distribution (p50, p95, p99, max)
 *   - HTTP error rate (%)
 *   - Target API process memory (RSS MB) sampled via PowerShell / OS
 *
 * Usage:
 *   bun run tests/load/run-local-benchmark.ts --base-url=http://127.0.0.1:3099 --pid=<apiPid>
 */

const args = process.argv.slice(2);
const baseUrlArg = args.find((a) => a.startsWith("--base-url="));
const pidArg = args.find((a) => a.startsWith("--pid="));
const BASE_URL = baseUrlArg
	? baseUrlArg.split("=")[1]
	: (process.env.BASE_URL ?? "http://127.0.0.1:3099");
const API_PID = pidArg ? Number(pidArg.split("=")[1]) : undefined;

const ENDPOINTS = [
	{ name: "GET /v1/health/live", path: "/v1/health/live", weight: 12 },
	{
		name: "GET /v1/public/bootstrap",
		path: "/v1/public/bootstrap",
		weight: 18,
	},
	{ name: "GET /v1/public/services", path: "/v1/public/services", weight: 15 },
	{ name: "GET /v1/public/works", path: "/v1/public/works", weight: 15 },
	{ name: "GET /v1/events", path: "/v1/events", weight: 20 },
	{ name: "GET /v1/courses", path: "/v1/courses", weight: 20 },
];

function pickEndpoint() {
	const r = Math.random() * 100;
	let acc = 0;
	for (const ep of ENDPOINTS) {
		acc += ep.weight;
		if (r <= acc) return ep;
	}
	return ENDPOINTS[0];
}

function percentile(sorted: number[], p: number): number {
	if (sorted.length === 0) return 0;
	const idx = Math.min(
		sorted.length - 1,
		Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
	);
	return sorted[idx];
}

async function sampleProcessMemoryMb(pid?: number): Promise<number | null> {
	if (!pid) return null;
	try {
		const proc = Bun.spawn(
			[
				"powershell",
				"-NoProfile",
				"-Command",
				`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).WorkingSet64`,
			],
			{ stdout: "pipe", stderr: "ignore" },
		);
		const text = await new Response(proc.stdout).text();
		const bytes = Number(text.trim());
		if (!Number.isFinite(bytes) || bytes <= 0) return null;
		return Math.round((bytes / (1024 * 1024)) * 10) / 10;
	} catch {
		return null;
	}
}

interface StageResult {
	stage: string;
	vus: number;
	durationSec: number;
	totalRequests: number;
	rps: number;
	errorCount: number;
	errorRatePct: number;
	p50Ms: number;
	p95Ms: number;
	p99Ms: number;
	maxMs: number;
	apiRssMb: number | null;
	statusCounts: Record<number, number>;
}

async function runStage(
	stage: string,
	vus: number,
	durationSec: number,
	thinkTimeMs: number,
): Promise<StageResult> {
	const latencies: number[] = [];
	const statusCounts: Record<number, number> = {};
	let errorCount = 0;

	const endAt = Date.now() + durationSec * 1000;
	const startedAt = Date.now();

	const workers = Array.from({ length: vus }, async () => {
		// Stagger VU startup slightly to avoid artificial 0ms synchronized stampede
		await Bun.sleep(Math.floor(Math.random() * 250));
		while (Date.now() < endAt) {
			const ep = pickEndpoint();
			const t0 = performance.now();
			try {
				const res = await fetch(`${BASE_URL}${ep.path}`, {
					headers: { Accept: "application/json" },
				});
				await res.arrayBuffer();
				const ms = performance.now() - t0;
				latencies.push(ms);
				statusCounts[res.status] = (statusCounts[res.status] ?? 0) + 1;
				if (res.status >= 400) {
					errorCount++;
				}
			} catch {
				const ms = performance.now() - t0;
				latencies.push(ms);
				statusCounts[0] = (statusCounts[0] ?? 0) + 1;
				errorCount++;
			}
			if (thinkTimeMs > 0) {
				await Bun.sleep(Math.floor(thinkTimeMs * (0.6 + Math.random() * 0.8)));
			}
		}
	});

	await Promise.all(workers);
	const elapsedSec = (Date.now() - startedAt) / 1000;
	latencies.sort((a, b) => a - b);

	const totalRequests = latencies.length;
	const apiRssMb = await sampleProcessMemoryMb(API_PID);

	return {
		stage,
		vus,
		durationSec: Math.round(elapsedSec * 10) / 10,
		totalRequests,
		rps: Math.round((totalRequests / elapsedSec) * 10) / 10,
		errorCount,
		errorRatePct:
			totalRequests > 0
				? Math.round((errorCount / totalRequests) * 10_000) / 100
				: 0,
		p50Ms: Math.round(percentile(latencies, 50) * 10) / 10,
		p95Ms: Math.round(percentile(latencies, 95) * 10) / 10,
		p99Ms: Math.round(percentile(latencies, 99) * 10) / 10,
		maxMs: Math.round(percentile(latencies, 100) * 10) / 10,
		apiRssMb,
		statusCounts,
	};
}

async function main() {
	console.log(`\n=== Nachee Events Load Benchmark ===`);
	console.log(`Target: ${BASE_URL}`);

	const memBefore = await sampleProcessMemoryMb(API_PID);
	if (memBefore !== null) {
		console.log(`API RSS before load: ${memBefore} MB`);
	}

	// Quick warmup
	await runStage("Warmup (20 VUs)", 20, 3, 100);

	const results: StageResult[] = [];
	results.push(
		await runStage("Baseline (100 concurrent learners)", 100, 12, 400),
	);
	results.push(
		await runStage("Launch Peak (200 concurrent learners)", 200, 15, 400),
	);
	results.push(
		await runStage("Stress Spike (300 concurrent learners)", 300, 10, 300),
	);

	console.log("\n--- Measured Results ---");
	for (const r of results) {
		const passLatency = r.p95Ms < 500 ? "PASS" : "FAIL";
		const passErrors = r.errorRatePct < 1 ? "PASS" : "FAIL";
		console.log(
			`${r.stage}\n` +
				`  Requests: ${r.totalRequests} (${r.rps} req/s) | Errors: ${r.errorCount} (${r.errorRatePct}% ${passErrors})\n` +
				`  Latency:  p50=${r.p50Ms}ms  p95=${r.p95Ms}ms (${passLatency})  p99=${r.p99Ms}ms  max=${r.maxMs}ms\n` +
				`  Statuses: ${JSON.stringify(r.statusCounts)}${r.apiRssMb !== null ? ` | API RSS: ${r.apiRssMb} MB` : ""}`,
		);
	}

	const baselineAndPeakFailed = results
		.slice(0, 2)
		.some((r) => r.p95Ms >= 500 || r.errorRatePct >= 1);

	console.log(
		`\nGate Check (100 & 200 VUs: p95 < 500ms, errors < 1%): ${baselineAndPeakFailed ? "FAILED" : "PASSED"}`,
	);

	if (baselineAndPeakFailed) {
		process.exit(1);
	}
}

await main();
