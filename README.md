# Aegis Pulse Mesh

Live 3-server telemetry and async job orchestration demo built by Aegis Multi-Server Pipeline (Web + API + Worker).

- **Spec ID**: `msb_948325e6-c71`
- **Tier**: `free_demo`
- **Generator Model**: `deterministic-scaffold`

### Computed Engineering Mathematics — Aegis Pulse Mesh (free_demo)
- **Traffic (Little's Law)**: 36,000 req/day | Avg **0.4167 RPS** | Peak **1.6668 RPS** (1.3334 read / 0.3334 write) | Concurrency **4** | Bandwidth **0.2084 Mbps**
- **Latency Budget (P99 <= 250 ms)**: Edge 37.5 ms + API 62.5 ms + DB 87.5 ms + Cache/Hop 25 ms + Tail 37.5 ms | Est. P50 **38 ms**, P99 **121.6 ms** (WITHIN BUDGET)
- **Compute Sizing (M/M/c, target rho <= 0.65)**: Web **1x free** | API **1x free** (rho=0.3) | Worker **1x free_web_worker**
- **Database Sizing**: 43,209 rows/day -> 15,771,285 rows (365d) | Raw 15.0407 GB -> Provisioned **40 GB** (existing_db) | Pool **20/API + 10/worker = 30/97** (30.93%)
- **Queue Throughput**: 12 jobs/min (0.2 jobs/s) | Capacity 4.4444 jobs/s/worker (rho=0.045) | 3x spike drain: **0s**

| Service | Type | Plan | Instances | Unit | Subtotal | Notes |
|---|---|---|---:|---:|---:|---|
| web | web_service | free | 1 | $0/mo | $0/mo | Next/Node web frontend (512 MB RAM, 0.1 vCPU) |
| api | web_service | free | 1 | $0/mo | $0/mo | Stateless REST API (512 MB RAM, 0.1 vCPU) |
| worker | web_service | free | 1 | $0/mo | $0/mo | Free-tier HTTP worker service (/healthz + /worker/tick) so demo spend stays $0 |
| database | postgres | existing_db | 1 | $0/mo | $0/mo | Reuses existing Postgres instance (0 incremental spend) |
| **Total** | | | | | **$0/mo** | Free tier ($0/mo) |

**Failure Modes & Mitigations:**
- **database (db_pool_exhaustion)**: Trigger `Active connections > 30 (hard limit 97)` — Cap Prisma/pg pool at 20/API and 10/worker with 5s acquire timeout + PgBouncer at >3 instances.
- **worker (queue_backlog_divergence)**: Trigger `Arrival rate > 266.66 jobs/min (rho >= 1.0)` — FOR UPDATE SKIP LOCKED atomic claims, exponential backoff, dead-letter queue, and auto-scale above rho=0.75 (3x spike drains in 0s).
- **web/api/worker (container_oom)**: Trigger `Process RSS > 435 MB (85% of 512 MB)` — Stream large payloads, cap JSON body size to 1 MB, and set --max-old-space-size to 75% of container RAM.
- **deploy (zero_downtime_deploy_stall)**: Trigger `/healthz returns non-200 for > 15s during rollout` — Dedicated lightweight /healthz endpoint on every service verified post-deploy before reporting live.

## Services
- **api** (web_service, plan `free`, instances: 1, health: `/healthz`)
- **web** (web_service, plan `free`, instances: 1, health: `/healthz`)
- **worker** (web_service, plan `free`, instances: 1, health: `/healthz`)
- **database** (postgres, plan `existing_db`, instances: 1)

## Local Development & Verification
```bash
npm install
npm run typecheck
npm test
npm run build
```
