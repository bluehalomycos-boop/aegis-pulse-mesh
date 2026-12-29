export const APP_SPEC = {
  "specId": "msb_948325e6-c71",
  "appName": "Aegis Pulse Mesh",
  "slug": "aegis-pulse-mesh",
  "description": "Live 3-server telemetry and async job orchestration demo built by Aegis Multi-Server Pipeline (Web + API + Worker).",
  "tier": "free_demo",
  "sampleSeedTitle": "Aegis Pulse Mesh initial record",
  "engineeringMath": {
    "inputs": {
      "appName": "Aegis Pulse Mesh",
      "dailyActiveUsers": 1200,
      "requestsPerUserPerDay": 30,
      "peakToAverageRatio": 4,
      "readWriteRatio": 4,
      "avgPayloadKb": 16,
      "avgRowBytes": 1024,
      "rowsPerWrite": 1.5,
      "retentionDays": 365,
      "targetP99LatencyMs": 250,
      "avgServiceCpuMs": 18,
      "avgDbQueryMs": 8,
      "asyncJobsPerMinute": 12,
      "avgJobDurationMs": 450,
      "includeCache": false,
      "includeCron": false,
      "useExistingDatabase": true,
      "tier": "free_demo"
    },
    "traffic": {
      "dailyRequests": 36000,
      "avgRps": 0.4167,
      "peakRps": 1.6668,
      "readRps": 1.3334,
      "writeRps": 0.3334,
      "concurrentConnections": 4,
      "peakBandwidthMbps": 0.2084
    },
    "latencyBudget": {
      "targetP99Ms": 250,
      "edgeAndTlsMs": 37.5,
      "apiComputeMs": 62.5,
      "dbQueryAndPoolMs": 87.5,
      "cacheAndNetworkHopMs": 25,
      "p99TailHeadroomMs": 37.5,
      "estimatedP50Ms": 38,
      "estimatedP99Ms": 121.6,
      "withinBudget": true
    },
    "compute": {
      "serviceRatePerVcpuRps": 55.56,
      "targetUtilizationRho": 0.65,
      "webInstances": 1,
      "apiInstances": 1,
      "apiUtilizationRho": 0.3,
      "webPlan": "free",
      "apiPlan": "free",
      "workerPlan": "free_web_worker"
    },
    "database": {
      "dailyWriteRows": 43209,
      "projectedRowsAtRetention": 15771285,
      "rawDataGb": 15.0407,
      "indexAndWalMultiplier": 2.1,
      "headroomMultiplier": 1.25,
      "provisionedStorageGb": 40,
      "renderPlan": "existing_db",
      "planMaxConnections": 97,
      "reservedAdminConnections": 20,
      "poolPerApiInstance": 20,
      "poolPerWorkerInstance": 10,
      "totalPoolConnections": 30,
      "poolUtilizationPct": 30.93,
      "monthlyUsd": 0
    },
    "queue": {
      "jobsPerSecond": 0.2,
      "jobsPerMinute": 12,
      "concurrencyPerWorker": 2,
      "capacityPerWorkerJps": 4.4444,
      "workerInstances": 1,
      "utilizationRho": 0.045,
      "spike3xBacklogJobsPerMin": 0,
      "spike3xDrainTimeSec": 0
    },
    "cost": {
      "currency": "USD",
      "lines": [
        {
          "service": "web",
          "renderType": "web_service",
          "plan": "free",
          "instances": 1,
          "unitMonthlyUsd": 0,
          "subtotalMonthlyUsd": 0,
          "notes": "Next/Node web frontend (512 MB RAM, 0.1 vCPU)"
        },
        {
          "service": "api",
          "renderType": "web_service",
          "plan": "free",
          "instances": 1,
          "unitMonthlyUsd": 0,
          "subtotalMonthlyUsd": 0,
          "notes": "Stateless REST API (512 MB RAM, 0.1 vCPU)"
        },
        {
          "service": "worker",
          "renderType": "web_service",
          "plan": "free",
          "instances": 1,
          "unitMonthlyUsd": 0,
          "subtotalMonthlyUsd": 0,
          "notes": "Free-tier HTTP worker service (/healthz + /worker/tick) so demo spend stays $0"
        },
        {
          "service": "database",
          "renderType": "postgres",
          "plan": "existing_db",
          "instances": 1,
          "unitMonthlyUsd": 0,
          "subtotalMonthlyUsd": 0,
          "notes": "Reuses existing Postgres instance (0 incremental spend)"
        }
      ],
      "totalMonthlyUsd": 0,
      "requiresFounderApproval": false,
      "pricingBasis": "Render published plan rates (Free $0, Starter $7, Standard $25, Pro $85, Postgres Basic-256MB $6 / 1GB $19 / 4GB $75)"
    },
    "failureModes": [
      {
        "id": "db_pool_exhaustion",
        "component": "database",
        "triggerThreshold": "Active connections > 30 (hard limit 97)",
        "impact": "API requests block on pool checkout and breach P99 latency budget.",
        "mitigation": "Cap Prisma/pg pool at 20/API and 10/worker with 5s acquire timeout + PgBouncer at >3 instances."
      },
      {
        "id": "queue_backlog_divergence",
        "component": "worker",
        "triggerThreshold": "Arrival rate > 266.66 jobs/min (rho >= 1.0)",
        "impact": "Unbounded job lag and memory pressure on queue polling.",
        "mitigation": "FOR UPDATE SKIP LOCKED atomic claims, exponential backoff, dead-letter queue, and auto-scale above rho=0.75 (3x spike drains in 0s)."
      },
      {
        "id": "container_oom",
        "component": "web/api/worker",
        "triggerThreshold": "Process RSS > 435 MB (85% of 512 MB)",
        "impact": "Kernel OOMKill drops in-flight HTTP requests and resets worker leases.",
        "mitigation": "Stream large payloads, cap JSON body size to 1 MB, and set --max-old-space-size to 75% of container RAM."
      },
      {
        "id": "zero_downtime_deploy_stall",
        "component": "deploy",
        "triggerThreshold": "/healthz returns non-200 for > 15s during rollout",
        "impact": "Render aborts rollout and keeps previous release live.",
        "mitigation": "Dedicated lightweight /healthz endpoint on every service verified post-deploy before reporting live."
      }
    ],
    "formulasUsed": [
      "avgRps = (DAU * reqPerUserPerDay) / 86400",
      "peakRps = avgRps * peakToAverageRatio",
      "Little's Law concurrency: L = ceil(peakRps * (targetP99Ms / 1000) * 1.5)",
      "Bandwidth (Mbps) = (peakRps * avgPayloadKb * 8) / 1024",
      "M/M/c instance sizing: c = ceil(peakRps / (mu_instance * 0.65)), where mu_vcpu = 1000 / avgServiceCpuMs",
      "Postgres storage (GB) = ceil((writeRps * 86400 * rowsPerWrite * retentionDays * avgRowBytes / 1024^3) * 2.1 * 1.25)",
      "Connection pool cap: totalPool <= floor(0.80 * max_connections)",
      "Queue drain time under 3x spike: t_drain = max(0, (3*lambda_q - C_q)*60) / (C_q - lambda_q)"
    ]
  }
} as const;

export interface RecordItem {
  id: string;
  title: string;
  status: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface AsyncJobItem {
  id: string;
  kind: string;
  status: "queued" | "done" | "failed";
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  createdAt: string;
}
