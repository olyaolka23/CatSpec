/**
 * The CatSpec Agent Skill (ADR-029): `skills/catspec/SKILL.md` names only commands and MCP tools
 * that exist, so agents never run a command this version doesn't have, and the build ships it in
 * `dist/skills/catspec/` for `npx skills sync`.
 */
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { cliEngine, run } from "@catspec/cli";
import { createServer } from "@catspec/mcp";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";

const packageDir = join(import.meta.dirname, "..");
const skillFile = join(packageDir, "..", "..", "skills", "catspec", "SKILL.md");
const skill = readFileSync(skillFile, "utf8");

/** The frontmatter fields of the skill, one `key: value` per line. */
function frontmatter(text: string): Record<string, string> {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, "\n"));
  if (!block) throw new Error("SKILL.md has no frontmatter");
  return Object.fromEntries(
    block[1]!.split("\n").map((line) => {
      const colon = line.indexOf(":");
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
    }),
  );
}

/** Every `catspec <command> [<subcommand>]` in inline code, without its arguments and options. */
function commands(text: string): string[] {
  const found = new Set<string>();
  for (const [, code] of text.matchAll(/`((?:npx )?catspec [^`]+)`/g)) {
    const words = code!.replace(/^npx /, "").split(/\s+/).slice(1);
    const path = [];
    for (const word of words) {
      if (!/^[a-z][a-z-]*$/.test(word)) break;
      path.push(word);
    }
    found.add(path.join(" "));
  }
  return [...found];
}

/** The command names `catspec <args> --help` lists under "Commands:". */
async function commandNames(args: string[]): Promise<string[]> {
  let stdout = "";
  const write = (text: string) => ((stdout += text), true);
  await run([...args, "--help"], { cwd: tmpdir(), stdout: { write }, stderr: { write } });
  const section = stdout.split(/^Commands:$/m)[1] ?? "";
  return [...section.matchAll(/^ {2}([a-z][a-z-]*)/gm)].map(([, name]) => name!);
}

describe("the CatSpec Agent Skill", () => {
  it("has the frontmatter the Agent Skills format requires", () => {
    const fields = frontmatter(skill);
    expect(fields.name).toBe("catspec");
    expect(fields.description?.length).toBeGreaterThan(0);
    expect(fields.description!.length).toBeLessThanOrEqual(1024);
  });

  it("names only commands this CLI has", async () => {
    const used = commands(skill).filter((path) => path !== "");
    expect(used).toEqual(expect.arrayContaining(["next", "check", "guide"]));
    const top = await commandNames([]);
    for (const path of used) {
      const [command, sub] = path.split(" ");
      expect(top, `catspec ${path}`).toContain(command);
      // A word after a command that has subcommands must be one of them; otherwise it's an argument.
      const subs = await commandNames([command!]);
      if (sub !== undefined && subs.length > 0) expect(subs, `catspec ${path}`).toContain(sub);
    }
  });

  it("names only MCP tools the server has", async () => {
    const engine = cliEngine();
    const server = createServer({ root: tmpdir(), engine, guide: () => Promise.resolve([]) });
    const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    const client = new Client({ name: "skill-check", version: "0.0.0" });
    await client.connect(clientSide);
    try {
      const { tools } = await client.listTools();
      const available = new Set(tools.map((tool) => tool.name));
      const named = [...skill.matchAll(/`([a-z]+_[a-z_]+)`/g)].map(([, name]) => name!);
      expect(named.length).toBeGreaterThan(0);
      expect(named.filter((name) => !available.has(name))).toEqual([]);
    } finally {
      await client.close();
      await server.close();
      await engine.close();
    }
  });

  it("ships in the package, the same as in the repository", () => {
    const shipped = readFileSync(join(packageDir, "dist", "skills", "catspec", "SKILL.md"), "utf8");
    expect(shipped).toBe(skill);
  });
});
