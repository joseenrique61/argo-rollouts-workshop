import os from 'node:os';

export function load() {
	return {
		strategy: 'Blue-Green',
		version: process.env.APP_VERSION || 'v1',
		simulateError: process.env.SIMULATE_ERROR === 'true',
		pod: os.hostname(),
		timestamp: new Date().toISOString()
	};
}
