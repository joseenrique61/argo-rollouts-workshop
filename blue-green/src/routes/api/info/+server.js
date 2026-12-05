import os from 'node:os';
import { json } from '@sveltejs/kit';

export function GET() {
	const version = process.env.APP_VERSION || 'v1';
	const simulateError = process.env.SIMULATE_ERROR === 'true';

	const payload = {
		strategy: 'blue-green',
		version,
		pod: os.hostname(),
		healthy: !simulateError,
		timestamp: new Date().toISOString()
	};

	if (simulateError) {
		return json(
			{ ...payload, error: 'Simulated v2 application failure' },
			{ status: 500, headers: { 'cache-control': 'no-store' } }
		);
	}

	return json(payload, { headers: { 'cache-control': 'no-store' } });
}
