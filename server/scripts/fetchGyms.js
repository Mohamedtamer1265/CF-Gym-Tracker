// Re-downloads the public gym list into server/model/gyms.json.
// Usage: npm run fetch-gyms
import { updateGymsFile } from "../services/cacheGyms.js";

try {
  const { count } = await updateGymsFile();
  console.log(`Saved ${count} gyms to server/model/gyms.json`);
} catch (err) {
  console.error("Could not fetch gyms, existing file kept:", err.message);
  process.exitCode = 1;
}
