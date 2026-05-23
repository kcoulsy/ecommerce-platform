import {
  runAbandonedCartCleanupJob,
  runExpireCheckoutSessionsJob,
  runReleaseExpiredReservationsJob,
} from "./checkout-cleanup";
import { runSearchIndexJobsJob } from "./search-index";

export {
  runAbandonedCartCleanupJob,
  runExpireCheckoutSessionsJob,
  runReleaseExpiredReservationsJob,
} from "./checkout-cleanup";
export { runSearchIndexJobsJob } from "./search-index";

export async function runAllWorkerJobs() {
  return Promise.all([
    runReleaseExpiredReservationsJob(),
    runExpireCheckoutSessionsJob(),
    runAbandonedCartCleanupJob(),
    runSearchIndexJobsJob(),
  ]);
}
