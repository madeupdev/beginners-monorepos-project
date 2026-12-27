import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, rm, rmdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const LECTURES = {
  b01: "Welcome: see what we'll build",
  b02: "What is a monorepo?",
  b03: "Set up and follow along",
  b04: "File imports and package imports",
  b05: "How Node finds a package",
  b06: "Link a local package",
  b07: "The tsconfig paths shortcut",
  b08: "Define your workspace",
  b09: "Declare the local dependency",
  b10: "Share a third-party package",
  b11: "Add a browser app",
  b12: "Run scripts from the root",
  b13: "Challenge: why won't it build?",
  b14: "The same project in npm",
  b15: "Run your build with Nx",
  b16: "The same build with Turborepo",
  b17: "Which one, and where you are now",
  b18: "Bonus Lecture",
};
const LECTURES_WITHOUT_CODE = new Set(["b01", "b02", "b03", "b17", "b18"]);

// Vite starts at 5173 for "dev" and 4173 for "preview". If a port is taken, it
// tries the next one.
const APP_PORTS = [5173, 4173].flatMap((first) => Array.from({ length: 10 }, (_, i) => first + i));
const APP_TITLE = "<title>Delivery preview</title>";

// Folders the tools create, and can create again. Nothing else is ever deleted.
const GENERATED_IN_ROOT = ["node_modules", ".nx", ".turbo"];
const GENERATED_IN_PROJECTS = ["node_modules", "dist", ".turbo"];

const UNFINISHED_GIT_WORK = [
  "MERGE_HEAD",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD",
  "rebase-merge",
  "rebase-apply",
];

export class LectureError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "LectureError";
  }
}

// The first lectures have no lockfile, because there's nothing to install.
export function installCommand(root) {
  if (existsSync(join(root, "pnpm-lock.yaml"))) return "pnpm install --frozen-lockfile";
  if (existsSync(join(root, "package-lock.json"))) return "npm ci";
  return undefined;
}

function readLecture(args) {
  const match = args.length === 1 && /^b(\d{1,2})$/iu.exec(args[0]);
  const id = match ? `b${match[1].padStart(2, "0")}` : undefined;

  if (!id || !Object.hasOwn(LECTURES, id)) {
    throw new LectureError(
      `There's no lecture called "${args.join(" ")}". Use a number from b04 to b16, such as "pnpm run lecture b09". Run "pnpm run lecture" to see the list.`,
    );
  }

  if (LECTURES_WITHOUT_CODE.has(id)) {
    throw new LectureError(
      `There's nothing to run in ${id.toUpperCase()}. The lectures with code are B04 to B16.`,
    );
  }

  return id;
}

async function isAppRunning(port) {
  try {
    const response = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(1_000) });
    return (await response.text()).includes(APP_TITLE);
  } catch {
    return false;
  }
}

export async function goToLecture(args, options = {}) {
  const root = resolve(options.root ?? process.cwd());
  const env = options.env ?? process.env;
  const log = options.log ?? console.log;
  const ports = options.ports ?? APP_PORTS;

  const tryGit = (...gitArgs) =>
    spawnSync("git", gitArgs, { cwd: root, env, encoding: "utf8" });
  const git = (...gitArgs) => {
    const result = tryGit(...gitArgs);

    if (result.status !== 0) {
      throw new LectureError(
        `"git ${gitArgs.join(" ")}" failed.\n${result.stderr || result.error?.message || ""}`.trim(),
        { cause: result.error },
      );
    }

    return result.stdout.trim();
  };

  if (args.length === 0) {
    log("Move this project to the start of a lecture:\n");
    for (const [id, title] of Object.entries(LECTURES)) log(`  ${id}  ${title}`);
    log('\nFor example: "pnpm run lecture b09". Your own changes are saved first.');
    return;
  }

  // Check everything before changing anything.
  const id = readLecture(args);
  const tag = `${id}-start`;
  const name = `${id.toUpperCase()}, "${LECTURES[id]}"`;

  if (tryGit("rev-parse", "--verify", "--quiet", `refs/tags/${tag}^{commit}`).status !== 0) {
    throw new LectureError(
      `This copy of the project doesn't have the "${tag}" tag. Run "git fetch --tags" and try again.`,
    );
  }

  const unfinished =
    git("diff", "--name-only", "--diff-filter=U") !== "" ||
    UNFINISHED_GIT_WORK.some((file) =>
      existsSync(resolve(root, git("rev-parse", "--git-path", file))),
    );

  if (unfinished) {
    throw new LectureError(
      "Git is in the middle of a merge or a rebase. Finish or cancel it, then try again.",
    );
  }

  // Git replaces a file without saying so if the student has told it to ignore
  // that file.
  const files = git("ls-tree", "-r", "-z", "--name-only", tag).split("\0").filter((file) => file && existsSync(join(root, file)));
  const clashes = files.length > 0 ? git("ls-files", "--others", "--ignored", "--exclude-standard", "--", ...files) : "";

  if (clashes) {
    throw new LectureError(
      `${id.toUpperCase()} has its own copy of a file that you've told Git to ignore, and yours would be lost. Move it out of the project, then try again:\n\n${clashes}`,
    );
  }

  const running = await Promise.all(ports.map(isAppRunning));

  if (running.includes(true)) {
    throw new LectureError(
      `The app is still running at http://localhost:${ports[running.indexOf(true)]}. Stop it with Ctrl+C in its terminal, then try again.`,
    );
  }

  const saved = [];

  // Commits made without a branch would be hard to find again.
  const onBranch = tryGit("symbolic-ref", "--quiet", "HEAD").status === 0;

  if (!onBranch && git("for-each-ref", "--count=1", "--contains=HEAD") === "") {
    let branch = `my-work-before-${id}`;

    for (let number = 2; tryGit("rev-parse", "--verify", "--quiet", `refs/heads/${branch}`).status === 0; number += 1) {
      branch = `my-work-before-${id}-${number}`;
    }

    git("branch", branch);
    saved.push(`Your commits are on the branch "${branch}".`);
  }

  if (git("status", "--porcelain", "--untracked-files=normal") !== "") {
    const lastSaved = () => tryGit("rev-parse", "--verify", "--quiet", "--short", "refs/stash").stdout.trim();
    const before = lastSaved();
    git("stash", "push", "--include-untracked", "--message", `before ${id}`);
    const change = lastSaved();

    // This command goes back to the lecture the changes were made in, so they
    // always fit.
    if (change !== before) {
      saved.push(
        `Your changes are saved in Git. To go back to them, run "git stash branch my-changes-${change} ${change}".`,
      );
    }
  }

  for (const message of saved) log(message);

  await removeGeneratedFiles(root, { env, tryGit });

  git("switch", "--detach", tag);

  const install = installCommand(root);

  if (install) {
    log(`The code is now at the start of ${name}. Running "${install}".\n`);
    const result = spawnSync(install, { cwd: root, env, shell: true, stdio: "inherit" });

    if (result.status !== 0) {
      throw new LectureError(
        `The code is at the start of ${id.toUpperCase()}, but the install didn't finish. Fix the problem above, then run "${install}".`,
        { cause: result.error },
      );
    }
  }

  log(`\nReady for ${name}.`);
  if (install) for (const message of saved) log(message);
}

async function removeGeneratedFiles(root, { env, tryGit }) {
  // Nx keeps a background process with its files open.
  const nx = join(root, "node_modules", "nx", "bin", "nx.js");

  if (existsSync(nx)) {
    spawnSync(process.execPath, [nx, "daemon", "--stop"], {
      cwd: root,
      env,
      stdio: "ignore",
      timeout: 15_000,
    });
  }

  const folders = GENERATED_IN_ROOT.map((name) => join(root, name));

  for (const group of ["apps", "packages"]) {
    for (const project of await subfolders(join(root, group))) {
      folders.push(...GENERATED_IN_PROJECTS.map((name) => join(project, name)));
    }
  }

  for (const folder of folders) {
    if (tryGit("ls-files", "--", folder).stdout.trim() !== "") continue;
    await rm(folder, { recursive: true, force: true, maxRetries: 3 });
  }

  // Git doesn't track folders, so it leaves behind any that are now empty.
  for (const group of ["apps", "packages"]) {
    for (const folder of [...(await subfolders(join(root, group))), join(root, group)]) {
      if (existsSync(folder) && (await readdir(folder)).length === 0) await rmdir(folder);
    }
  }
}

async function subfolders(folder) {
  if (!existsSync(folder)) return [];
  const entries = await readdir(folder, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => join(folder, entry.name));
}
