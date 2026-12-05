<script>
	let { data } = $props();

	let checking = $state(false);
	let checkResult = $state(null);

	const slot = $derived(
		data.simulateError ? 'buggy' : data.version.startsWith('v2') ? 'green' : 'blue'
	);

	async function runSmokeCheck() {
		checking = true;
		const basePath = window.location.pathname.replace(/\/$/, '');
		try {
			const res = await fetch(`${basePath}/api/info?t=${Date.now()}`, { cache: 'no-store' });
			const body = await res.json();
			checkResult = { ok: res.ok, status: res.status, body };
		} catch (err) {
			checkResult = { ok: false, status: 0, body: { error: String(err) } };
		}
		checking = false;
	}
</script>

<main class="page {slot}">
	<section class="card">
		<div class="badges">
			<span class="badge strategy">{data.strategy} Strategy</span>
			<span class="badge slot">{slot === 'buggy' ? 'Incident' : slot}</span>
			<span class="badge version">{data.version}</span>
		</div>

		<h1>Argo Rollouts Blue-Green Demo</h1>

		{#if data.simulateError}
			<div class="alert" role="alert">
				<strong>Simulated Incident Active:</strong> Validation endpoint <code>/api/info</code>
				returns HTTP 500. Do not promote preview (or roll back active).
			</div>
		{:else if slot === 'green'}
			<p class="lead">
				<strong>Green ({data.version})</strong> environment ready for preview validation and manual
				promotion.
			</p>
		{:else}
			<p class="lead">
				<strong>Blue ({data.version})</strong> active production environment serving live traffic.
			</p>
		{/if}

		<dl class="meta">
			<div>
				<dt>Pod Hostname</dt>
				<dd><code>{data.pod}</code></dd>
			</div>
			<div>
				<dt>Environment Slot</dt>
				<dd>{slot === 'blue' ? 'Blue (Active v1)' : slot === 'green' ? 'Green (Preview v2)' : 'Degraded (v2-buggy)'}</dd>
			</div>
			<div>
				<dt>Rendered At</dt>
				<dd><code>{data.timestamp}</code></dd>
			</div>
		</dl>

		<div class="check">
			<button onclick={runSmokeCheck} disabled={checking}>
				{checking ? 'Checking /api/info...' : 'Validate /api/info Endpoint'}
			</button>

			{#if checkResult}
				<div class="result {checkResult.ok ? 'ok' : 'fail'}">
					HTTP {checkResult.status} — {checkResult.ok ? 'Healthy' : checkResult.body.error || 'Failed'}
					(pod: <code>{checkResult.body.pod || 'unknown'}</code>)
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

	.page.blue {
		background: linear-gradient(135deg, #1e3a8a, #2563eb);
	}

	.page.green {
		background: linear-gradient(135deg, #065f46, #10b981);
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
		flex-wrap: wrap;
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

	.blue .badge.slot,
	.blue .badge.version {
		background: #dbeafe;
		color: #1d4ed8;
	}

	.green .badge.slot,
	.green .badge.version {
		background: #d1fae5;
		color: #047857;
	}

	.buggy .badge.slot,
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

	.check {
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

	.result {
		padding: 0.75rem 1rem;
		border-radius: 8px;
		font-size: 0.9rem;
		font-weight: 600;
	}

	.result.ok {
		background: #ecfdf5;
		color: #065f46;
	}

	.result.fail {
		background: #fef2f2;
		color: #991b1b;
	}
</style>
