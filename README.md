# Monorepos: A Beginner's Guide

The project for the Udemy course **Monorepos – A Beginner's Guide**.

It has a small web page and a small report. Both show the same delivery
estimate, and both get it from one shared package. We build it up one lecture at
a time.

## What you need

- [Git](https://git-scm.com/downloads)
- Node 26.15.1
- pnpm 12.31.0

Install Node from
[nodejs.org](https://nodejs.org/en/download/archive/v26.15.1). Then install
pnpm:

```sh
npm install --global pnpm@12.31.0
```

If you already use mise or asdf, the `.tool-versions` file lists both versions.
Update mise first, because old releases can't find pnpm 12.

Other versions of Node 26 and pnpm 12 should work, but you could see different
messages from the ones in the course.

## Get the project

```sh
git clone --branch b04-start https://github.com/madeupdev/beginners-monorepos-project
```

```sh
cd beginners-monorepos-project
```

Git prints a note about a "detached HEAD". That's expected. It means you're at a
fixed point in the project, not on a branch.

## Move to any lecture

Each lecture with code has its own starting point. If the app is running, stop
it with Ctrl+C. Then run this in the project's top folder, with the number of
your lecture:

```sh
pnpm run lecture b09
```

It saves your changes in Git, moves the code to the start of that lecture and
installs what it needs. To list the lectures, run `pnpm run lecture`.

If you had changes, it prints a command that takes you back to them. The command
returns you to the lecture you were on, on a branch of your own.

If it doesn't run:

- **"Missing script: lecture"** means you're in one of the smaller folders. Run
  `cd ../..` first.
- **An error about `package.json`** means there's a typo in that file. This does
  the same job without reading it:

  ```sh
  node scripts/lecture.mjs b09
  ```

## Licence

Free for noncommercial use. See [LICENSE.md](LICENSE.md).
