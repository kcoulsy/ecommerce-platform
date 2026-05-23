import { env } from "@ecommerce-platform/env/server";
import { runAllWorkerJobs } from "../../server/src/modules/jobs";

let shuttingDown = false;
let running = false;

async function runCycle() {
  if (running) {
    return;
  }

  running = true;
  const startedAt = Date.now();

  try {
    const results = await runAllWorkerJobs();
    console.log(
      JSON.stringify({
        level: "info",
        message: "worker cycle completed",
        durationMs: Date.now() - startedAt,
        jobs: results,
      }),
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        message: "worker cycle failed",
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  } finally {
    running = false;
  }
}

async function main() {
  process.on("SIGINT", () => {
    shuttingDown = true;
  });
  process.on("SIGTERM", () => {
    shuttingDown = true;
  });

  while (!shuttingDown) {
    await runCycle();
    await Bun.sleep(env.WORKER_POLL_INTERVAL_MS);
  }

  while (running) {
    await Bun.sleep(100);
  }
}

if (import.meta.main) {
  await main();
}
