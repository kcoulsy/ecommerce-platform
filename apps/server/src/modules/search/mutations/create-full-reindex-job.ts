import { createSearchIndexJob } from "./create-search-index-job";

export async function createFullReindexJob() {
  return createSearchIndexJob({ jobType: "full_reindex" });
}
