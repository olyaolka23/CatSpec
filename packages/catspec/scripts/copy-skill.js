/**
 * Puts the CatSpec Agent Skill (`skills/catspec/SKILL.md` at the repository root) in
 * `dist/skills/catspec/`, or in the folder given as the first argument, so every published
 * version ships the skill that matches its CLI and `npx skills sync` finds it (ADR-029).
 */
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { argv } from "node:process";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(packageDir, "..", "..", "skills", "catspec", "SKILL.md");
const target = resolve(argv[2] ?? join(packageDir, "dist", "skills", "catspec"));

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
copyFileSync(source, join(target, "SKILL.md"));
