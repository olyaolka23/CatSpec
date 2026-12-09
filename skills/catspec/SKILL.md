---
name: catspec
description: Keep code in line with its CatSpec specs. Use in a repository that has catspec.yaml or *.spec.md files, when implementing or fixing a feature or work item, before saying work is done, or when a CatSpec check, hook or CS diagnostic reports a failure.
license: Apache-2.0
---

# CatSpec

CatSpec binds specs (`<spec-id>.spec.md`) to code and checks that the code keeps their
contracts. Use it to know what to do next, to check your work, and to close a work item only
when its checks pass.

## Before you start

1. Check that the repository uses CatSpec: it has `catspec.yaml` at its root. If it doesn't,
   don't set CatSpec up on your own. Tell the user, and run `npx catspec init` only if they ask.
2. Use the CatSpec installed in the repository: `npx --no catspec --version` should print a
   version (`--no` stops npx from downloading it). If it fails, CatSpec isn't installed: ask the
   user before installing it (`npm install -D catspec`). Run every `catspec` command below
   through npx, for example `npx catspec next <feature>`.
3. If the CatSpec MCP server is connected, prefer its tools. They do the same as the commands
   below: `next_step` (`catspec next`), `start_stage` / `finish_stage` (`catspec stage`),
   `check_compliance` (`catspec check --spec`), `get_spec_context` (`catspec show`),
   `read_guide` (`catspec guide`).

## Work on a feature

Run `catspec next <feature>`, where `<feature>` is the folder name of the feature. It prints
the current stage, what to read, what to produce, and which work items are ready. Stage names
depend on the repository's workflow (for example `spec`, `plan`, `task`, `close`, or OpenSpec's
`apply` and `archive`), so always take them from `catspec next`.

For each stage:

1. `catspec stage start <stage> <feature-or-spec-id>`. If it is refused, stop and do what it
   says, usually the stage that `catspec next` names. Don't add `--force` unless the user asks.
2. Do the stage's work (read and produce the files that `catspec next` lists).
3. `catspec stage finish <stage> <feature-or-spec-id>`.

## Implement a work item

For a work item (spec) `<id>` in the default workflow (other workflows name these stages
differently: use the names `catspec next` prints):

1. `catspec stage start task <id>` before you change code.
2. After each change, run `catspec check --spec <id>`. For every failing item it prints
   `expected`, `found` and `fix`. Fix the code until it prints `DONE`.
3. Tick the tasks you finished in `<id>.spec.md`.
4. `catspec stage finish task <id>`, then `catspec stage finish close <id>`. Closing sets the
   spec to `implemented` only when its contracts pass, its tasks are ticked and there is no drift.

Before you tell the user the work is done, run `catspec check` and make sure it reports
0 errors.

## Never

- Weaken, delete or rebind a contract in a `*.spec.md` to make a check pass. If the contract
  looks wrong, ask the user.
- Edit a `*.lock.json` file by hand. If a signature change is intended, ask the user before you
  run `catspec accept <id>`.
- Skip CatSpec's git hook (`git commit --no-verify`) or use `--force` without the user's OK.

## Learn more

`catspec guide` lists the user guide of the installed version, and `catspec guide <page>`
prints a page: `quick-start`, `spec-format`, `rules`, `diagnostics`, `commands`, `agents`,
`workflow-presets`, `faq`. Look up a diagnostic code (`CS0201`, ...) in `diagnostics`.
