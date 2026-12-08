// Runs once a day: deletes uploaded documents that were never sent with a Skills Check
// (for example, someone uploaded files and then closed the page). Sent files are deleted straight away.
import { uploadsStore } from "../lib/shared.mjs";

const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export default async () => {
  const store = uploadsStore();
  const { blobs } = await store.list();
  let removed = 0;
  for (const { key } of blobs) {
    const meta = await store.getMetadata(key);
    if (!meta || Date.now() - Number(meta.metadata.created || 0) > MAX_AGE_MS) {
      await store.delete(key);
      removed++;
    }
  }
  console.log("cleanup-uploads: removed " + removed + " old file pieces");
};

export const config = { schedule: "@daily" };
