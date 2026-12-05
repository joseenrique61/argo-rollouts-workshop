<script>
	let { data } = $props();

	let probing = $state(false);
	let probeResults = $state(null);

	const theme = $derived(
		data.simulateError ? 'buggy' : data.version.startsWith('v2') ? 'v2' : 'v1'
	);

	async function runTrafficProbe() {
		probing = true;
		const counts = { v1: 0, v2: 0, errors: 0 };
		const pods = new Set();

		const basePath = window.location.pathname.replace(/\/$/, '');

		for (let i = 0; i < 10; i++) {
			try {
				const res = await fetch(`${basePath}/api/info?t=${Date.now()}-${i}`, { cache: 'no-store' });
				const body = await res.json();
				if (body.pod) pods.add(body.pod);
				if (!res.ok) {
					counts.errors++;
				} else if (String(body.version).startsWith('v2')) {
					counts.v2++;
				} else {
					counts.v1++;
				}
			} catch {
				counts.errors++;
			}
		}

		probeResults = { ...counts, uniquePods: pods.size };
		probing = false;
	}
</script>

<main class="page {theme}">
	<section class="card">
		<div class="badges">
			<span class="badge strategy">{data.strategy} Strategy</span>
			<span class="badge version">{data.version}</span>
		</div>

		<h1>Argo Rollouts Canary Demo</h1>

		{#if data.simulateError}
			<div class="alert" role="alert">
				<strong>Simulated Incident Active:</strong> This release returns HTTP 500 on
				<code>/api/info</code>. Abort and roll back to <code>v1</code>.
			</div>
		{:else if theme === 'v2'}
			<p class="lead">Canary release <strong>{data.version}</strong> is live with updated UI.</p>
		{:else}
			<p class="lead">Stable production baseline serving <strong>{data.version}</strong>.</p>
		{/if}

		<dl class="meta">
			<div>
				<dt>Pod Hostname</dt>
				<dd><code>{data.pod}</code></dd>
			</div>
			<div>
				<dt>Status</dt>
				<dd>{data.simulateError ? 'Degraded (500)' : 'Healthy (200)'}</dd>
			</div>
			<div>
				<dt>Rendered At</dt>
				<dd><code>{data.timestamp}</code></dd>
			</div>
		</dl>

		<div class="probe">
			<button onclick={runTrafficProbe} disabled={probing}>
				{probing ? 'Sending 10 requests...' : 'Probe Traffic Split (10 requests)'}
			</button>

			{#if probeResults}
				<div class="results">
					<span>v1: <strong>{probeResults.v1}</strong></span>
					<span>v2: <strong>{probeResults.v2}</strong></span>
					<span>500 errors: <strong>{probeResults.errors}</strong></span>
					<span>Unique pods: <strong>{probeResults.uniquePods}</strong></span>
				</div>
			{/if}
		</div>
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, -apple-system, sans-serif;
	}

	.page {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 1.5rem;
		color: #0f172a;
	}

	.page.v1 {
		background: linear-gradient(135deg, #0f172a, #1e3a8a);
	}

	.page.v2 {
		background: linear-gradient(135deg, #064e3b, #059669);
	}

	.page.buggy {
		background: linear-gradient(135deg, #7f1d1d, #dc2626);
	}

	.card {
		width: min(560px, 100%);
		background: #ffffff;
		border-radius: 14px;
		padding: 2rem;
		box-shadow: 0 20px 45px rgba(0, 0, 0, 0.25);
	}

	.badges {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.badge {
		padding: 0.25rem 0.65rem;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
	}

	.badge.strategy {
		background: #e2e8f0;
		color: #1e293b;
	}

	.v1 .badge.version {
		background: #dbeafe;
		color: #1d4ed8;
	}

	.v2 .badge.version {
		background: #d1fae5;
		color: #047857;
	}

	.buggy .badge.version {
		background: #fee2e2;
		color: #b91c1c;
	}

	h1 {
		margin: 0 0 0.75rem;
		font-size: 1.6rem;
	}

	.lead {
		margin: 0 0 1.25rem;
		color: #334155;
	}

	.alert {
		background: #fef2f2;
		border: 1px solid #fca5a5;
		color: #991b1b;
		padding: 0.85rem 1rem;
		border-radius: 8px;
		margin-bottom: 1.25rem;
	}

	.meta {
		display: grid;
		gap: 0.6rem;
		margin: 0 0 1.5rem;
		padding: 1rem;
		background: #f8fafc;
		border-radius: 8px;
	}

	.meta div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}

	dt {
		color: #64748b;
		font-size: 0.9rem;
	}

	dd {
		margin: 0;
		font-weight: 600;
	}

	.probe {
		display: grid;
		gap: 0.75rem;
	}

	button {
		padding: 0.7rem 1rem;
		border: 0;
		border-radius: 8px;
		background: #0f172a;
		color: #ffffff;
		font-weight: 600;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}

	.results {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		padding: 0.75rem 1rem;
		background: #f1f5f9;
		border-radius: 8px;
		font-size: 0.9rem;
	}
</style>
