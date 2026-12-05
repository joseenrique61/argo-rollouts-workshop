# Argo Rollouts Workshop — Canary & Blue-Green (SvelteKit)

Two minimal SvelteKit applications demonstrating progressive delivery with **Argo Rollouts** in Kubernetes:

- `canary/` — Canary strategy with 5 replicas (`20% -> 40% -> 60% -> 80% -> 100%`), timed validation pauses (`1m`), and manual promotion gates (`pause: {}`).
- `blue-green/` — Blue-Green strategy with `blue-green-active` and `blue-green-preview` services and manual promotion (`autoPromotionEnabled: false`).

## 1. Build Differentiated Container Images

Build `v1`, `v2`, and `v2-buggy` (simulated incident returning HTTP 500 on `/api/info`):

```bash
# Canary images
docker build --build-arg APP_VERSION=v1 -t canary-app:v1 ./canary
docker build --build-arg APP_VERSION=v2 -t canary-app:v2 ./canary
docker build --build-arg APP_VERSION=v2-buggy --build-arg SIMULATE_ERROR=true -t canary-app:v2-buggy ./canary

# Blue-Green images
docker build --build-arg APP_VERSION=v1 -t blue-green-app:v1 ./blue-green
docker build --build-arg APP_VERSION=v2 -t blue-green-app:v2 ./blue-green
docker build --build-arg APP_VERSION=v2-buggy --build-arg SIMULATE_ERROR=true -t blue-green-app:v2-buggy ./blue-green
```

> If using **Kind**, **Minikube**, or **k3d**, load these local images into the cluster before deploying (e.g., `kind load docker-image canary-app:v1 canary-app:v2 canary-app:v2-buggy ...` or `minikube image load ...`).

---

## 2. Canary Strategy Demo

### Deploy baseline (`v1`)
```bash
kubectl apply -f canary/k8s/namespace.yml
kubectl apply -f canary/k8s/
kubectl argo rollouts get rollout canary-app -n argo-rollouts-deployment-canary-ns --watch
```

Expose locally to inspect in the browser:
```bash
kubectl port-forward svc/canary-app 8081:80 -n argo-rollouts-deployment-canary-ns
```
Open `http://localhost:8081` (or test traffic split with `for i in $(seq 1 10); do curl -s http://localhost:8081/api/info; echo; done`).

### Progressive rollout to `v2` (20% steps + pauses + manual promotion)
```bash
kubectl argo rollouts set image canary-app canary-app=canary-app:v2 -n argo-rollouts-deployment-canary-ns
```
Stages:
1. `20%` (1/5 pods) — pauses `1m` for manual validation (or promote early).
2. `40%` (2/5 pods) — pauses indefinitely until manual promotion.
3. `60%` (3/5 pods) — pauses `1m`.
4. `80%` (4/5 pods) — pauses indefinitely until manual promotion.
5. `100%` (5/5 pods) — complete.

Promote manually at each pause:
```bash
kubectl argo rollouts promote canary-app -n argo-rollouts-deployment-canary-ns
```

### Simulate a problem & execute rollback
Deploy the broken image:
```bash
kubectl argo rollouts set image canary-app canary-app=canary-app:v2-buggy -n argo-rollouts-deployment-canary-ns
```
At 20% traffic, hit `http://localhost:8081` or click **Probe Traffic Split** — you will see HTTP 500 errors and the red degraded banner from `v2-buggy` pods.

Abort and roll back to the previous stable revision:
```bash
kubectl argo rollouts abort canary-app -n argo-rollouts-deployment-canary-ns
kubectl argo rollouts undo canary-app -n argo-rollouts-deployment-canary-ns
```

---

## 3. Blue-Green Strategy Demo

### Deploy baseline (`v1` — Blue)
```bash
kubectl apply -f blue-green/k8s/namespace.yml
kubectl apply -f blue-green/k8s/
kubectl argo rollouts get rollout blue-green-app -n argo-rollouts-deployment-blue-green-ns --watch
```

Port-forward both services in separate terminals:
```bash
kubectl port-forward svc/blue-green-active 8082:80 -n argo-rollouts-deployment-blue-green-ns
kubectl port-forward svc/blue-green-preview 8083:80 -n argo-rollouts-deployment-blue-green-ns
```
- `http://localhost:8082` serves the **Active** environment.
- `http://localhost:8083` serves the **Preview** environment.

### Release `v2` (Green) & promote manually
```bash
kubectl argo rollouts set image blue-green-app blue-green-app=blue-green-app:v2 -n argo-rollouts-deployment-blue-green-ns
```
1. Validate `v2` (Green) on `http://localhost:8083` while production on `http://localhost:8082` remains `v1` (Blue).
2. Promote manually when satisfied:
```bash
kubectl argo rollouts promote blue-green-app -n argo-rollouts-deployment-blue-green-ns
```
`http://localhost:8082` immediately switches to `v2` (Green).

### Simulate a problem & execute rollback
```bash
kubectl argo rollouts set image blue-green-app blue-green-app=blue-green-app:v2-buggy -n argo-rollouts-deployment-blue-green-ns
```
Inspect `http://localhost:8083` and click **Validate /api/info Endpoint** — it fails with HTTP 500.

Abort before promotion (or undo if already promoted):
```bash
kubectl argo rollouts abort blue-green-app -n argo-rollouts-deployment-blue-green-ns
kubectl argo rollouts undo blue-green-app -n argo-rollouts-deployment-blue-green-ns
```
