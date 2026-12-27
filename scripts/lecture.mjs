import { fileURLToPath } from "node:url";

import { goToLecture } from "./lib/lecture.mjs";

try {
  // The project's top folder, wherever this is run from.
  await goToLecture(process.argv.slice(2), { root: fileURLToPath(new URL("..", import.meta.url)) });
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
