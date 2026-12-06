import { execFile } from "node:child_process";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { realpathSync } from "node:fs";
import {
  chmod,
  link,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  rm,
  statfs,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { resolve as resolveImport } from "import-meta-resolve";
import { afterEach, describe, expect, test } from "vitest";
import { DEFAULT_LIMITS } from "../packages/workspace-core/src/config.ts";
import { atomicJson, PACKAGE, processIdentity } from "../packages/workspace-core/src/fs.ts";
import { helperAvailable, helperInvoke } from "../packages/workspace-core/src/helper.ts";
import {
  materializeSources,
  resolveSources,
} from "../packages/workspace-core/src/sources/index.ts";
import { localSourceBoundary } from "../packages/workspace-core/src/sources/local.ts";
import {
  digest,
  PhysicalWriter,
  runSource,
  withPrivateAcquisition,
} from "../packages/workspace-core/src/sources/process.ts";
import {
  createGitStagingChild,
  removeGitStagingChild,
  verifyGitStagingRoot,
} from "../packages/workspace-core/src/sources/unprivileged-staging.ts";
import type { WorkspaceSpec } from "../packages/workspace-core/src/types.ts";

const exec = promisify(execFile);
// Child processes import TypeScript sources through the repository's tsx loader.
const tsx = resolveImport("tsx", import.meta.url);
const roots: string[] = [];
const privateAclCheck =
  "if(/\\(I\\)|Everyone|Authenticated Users|BUILTIN\\\\Users/i.test(acl)||!/\\(F\\)/.test(acl))process.exit(4);";
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});
async function temporary(): Promise<string> {
  const root = await mkdtemp(join(realpathSync.native(tmpdir()), "allagents-source-test-"));
  roots.push(root);
  return root;
}
async function fixture(): Promise<{
  root: string;
  repository: string;
  staging: string;
  commit: string;
  spec: WorkspaceSpec;
}> {
  const root = await temporary();
  const repository = join(root, "repository");
  const staging = join(root, "staging");
  await mkdir(repository);
  await mkdir(staging);
  const git = (...args: string[]) =>
    exec("git", ["-C", repository, ...args], {
      env: {
        PATH: process.env.PATH,
        HOME: root,
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
      },
    });
  await git("init", "-b", "main");
  await git("config", "user.name", "Fixture");
  await git("config", "user.email", "fixture@example.invalid");
  await git("config", "core.symlinks", "true");
  await writeFile(join(repository, "hello.txt"), "hello\n");
  await writeFile(join(repository, "binary.bin"), Buffer.from([0, 1, 255]));
  await writeFile(join(repository, "run.sh"), "#!/bin/sh\necho hello\n");
  await chmod(join(repository, "run.sh"), 0o755);
  await symlink("hello.txt", join(repository, "link"));
  await git("add", ".");
  await git("update-index", "--chmod=+x", "run.sh");
  await git("commit", "-m", "fixture");
  const { stdout } = await git("rev-parse", "HEAD");
  const commit = stdout.trim();
  return {
    root,
    repository,
    staging,
    commit,
    spec: {
      sources: [
        {
          type: "git",
          repository: pathToFileURL(repository).href,
          ref: "main",
          destination: "project",
        },
      ],
    },
  };
}

const localDescribe = process.platform === "linux" ? describe : describe.skip;
localDescribe("bounded host-local acquisition", () => {
  test("includes ignored and untracked regular bytes, excludes Git metadata and preserves modes", async () => {
    const root = await temporary();
    const source = join(root, "skills");
    const staging = join(root, "staging");
    await mkdir(join(source, "example", "scripts"), { recursive: true });
    await mkdir(join(source, ".git"));
    await mkdir(staging);
    await writeFile(join(source, ".gitignore"), "*.sh\n");
    await writeFile(join(source, ".git", "private"), "metadata");
    await writeFile(join(source, "example", "SKILL.md"), "# Example\n");
    await writeFile(join(source, "example", "scripts", "task.sh"), "untracked script\n", {
      mode: 0o755,
    });
    await chmod(join(source, "example", "scripts", "task.sh"), 0o755);
    const spec: WorkspaceSpec = {
      sources: [{ type: "local", path: `${root}/sub/../skills`, destination: ".agents/skills" }],
    };
    const channels = { ALLAGENTS_LOCAL_SOURCE_ROOT: root };
    const [resolved] = await resolveSources(spec, channels);
    expect(resolved.type).toBe("local");
    await materializeSources([resolved], staging, DEFAULT_LIMITS, channels);
    expect(
      await readFile(join(staging, ".agents", "skills", "example", "scripts", "task.sh"), "utf8"),
    ).toBe("untracked script\n");
    expect((await readdir(join(staging, ".agents", "skills"))).sort()).toEqual(
      [".gitignore", "example"].sort(),
    );
    expect(
      (await lstat(join(staging, ".agents", "skills", "example", "scripts", "task.sh"))).mode &
        0o111,
    ).toBe(0o111);
  });
  test("preserves a package executable link and rejects changed or unsafe targets", async () => {
    const root = await temporary();
    const source = join(root, "source");
    const modules = join(source, "node_modules");
    await mkdir(join(modules, "esbuild/bin"), { recursive: true });
    await mkdir(join(modules, ".bin"));
    await writeFile(join(modules, "esbuild/bin/esbuild"), "executable", { mode: 0o755 });
    const bin = join(modules, ".bin/esbuild");
    await symlink("../esbuild/bin/esbuild", bin);
    const channels = { ALLAGENTS_LOCAL_SOURCE_ROOT: root };
    const spec: WorkspaceSpec = { sources: [{ type: "local", path: source, destination: "pkg" }] };
    const resolved = await resolveSources(spec, channels);
    expect(await resolveSources(spec, channels)).toEqual(resolved);
    const staging = join(root, "staging");
    await mkdir(staging);
    await materializeSources(resolved, staging, DEFAULT_LIMITS, channels);
    const output = join(staging, "pkg/node_modules/.bin/esbuild");
    expect(await readlink(output)).toBe("../esbuild/bin/esbuild");
    expect(await readFile(output, "utf8")).toBe("executable");
    await symlink("../..", join(modules, ".bin/root"));
    for (const target of ["root/../escape", "../.git/config", "esbuild", "missing"]) {
      await rm(bin);
      await symlink(target, bin);
      await expect(resolveSources(spec, channels)).rejects.toThrow(/symlink/i);
    }
    const changed = join(root, "changed");
    await mkdir(changed);
    await expect(materializeSources(resolved, changed, DEFAULT_LIMITS, channels)).rejects.toThrow(
      /changed/i,
    );
  });
  test("rejects a symlink ancestor, symlink entry, path escape and special file", async () => {
    const root = await temporary();
    const source = join(root, "source");
    const outside = await temporary();
    await mkdir(source);
    await symlink(outside, join(root, "alias"));
    const channels = { ALLAGENTS_LOCAL_SOURCE_ROOT: root };
    const spec = (path: string): WorkspaceSpec => ({
      sources: [{ type: "local", path, destination: "skills" }],
    });
    await expect(resolveSources(spec(join(root, "alias")), channels)).rejects.toThrow(/symlink/i);
    await expect(resolveSources(spec(outside), channels)).rejects.toThrow(/trusted source root/i);
    await symlink(join(outside, "secret"), join(source, "escape"));
    await expect(resolveSources(spec(source), channels)).rejects.toThrow(/symlink/i);
    await rm(join(source, "escape"));
    if (process.platform !== "win32") {
      await exec("mkfifo", [join(source, "pipe")]);
      await expect(resolveSources(spec(source), channels)).rejects.toThrow(/special file/i);
      await rm(join(source, "pipe"));
      await writeFile(join(outside, "secret"), "outside trusted root");
      await link(join(outside, "secret"), join(source, "linked"));
      await expect(resolveSources(spec(source), channels)).rejects.toThrow(/hard.?link/i);
    }
  });
  test("enforces exact byte budgets and rejects a changed source before seed publication", async () => {
    const root = await temporary();
    const source = join(root, "source");
    const staging = join(root, "staging");
    await mkdir(source);
    await mkdir(staging);
    await writeFile(join(source, "input"), "1234567");
    const spec: WorkspaceSpec = {
      sources: [{ type: "local", path: source, destination: "skills" }],
    };
    const channels = { ALLAGENTS_LOCAL_SOURCE_ROOT: root };
    const seven = { ...DEFAULT_LIMITS, maxDownloadBytes: 7, maxExtractedBytes: 7 };
    const [resolved] = await resolveSources(spec, channels, undefined, undefined);
    await expect(
      resolveSources({ ...spec, limits: { maxExtractedBytes: 6 } }, channels),
    ).rejects.toThrow(/byte limit/i);
    await materializeSources([resolved], staging, seven, channels);
    expect(await readFile(join(staging, "skills", "input"), "utf8")).toBe("1234567");
    await writeFile(join(source, "input"), "7654321");
    const second = join(root, "second");
    await mkdir(second);
    await expect(materializeSources([resolved], second, seven, channels)).rejects.toThrow(
      /changed during copy/i,
    );
  });
  test("requires a trusted root and honors cancellation before reading host files", async () => {
    const root = await temporary();
    const source = join(root, "source");
    await mkdir(source);
    await writeFile(join(source, "input"), "contents");
    const spec: WorkspaceSpec = {
      sources: [{ type: "local", path: source, destination: "skills" }],
    };
    await expect(resolveSources(spec, {})).rejects.toThrow(/ALLAGENTS_LOCAL_SOURCE_ROOT/);
    const controller = new AbortController();
    controller.abort(new Error("host acquisition cancelled"));
    await expect(
      resolveSources(spec, { ALLAGENTS_LOCAL_SOURCE_ROOT: root }, controller.signal),
    ).rejects.toThrow("host acquisition cancelled");
  });
  test("defaults the boundary to the nearest Git repository root, else the base path", async () => {
    const root = await temporary();
    const repo = join(root, "repo");
    const worktree = join(repo, "nested");
    await mkdir(join(repo, ".git"), { recursive: true });
    await mkdir(join(worktree, "evals", "deep"), { recursive: true });
    // Linked worktrees and submodules carry a `.git` file rather than a directory.
    await writeFile(join(worktree, ".git"), "gitdir: ../.git/worktrees/nested\n");
    expect(localSourceBoundary(join(repo, "evals"))).toBe(repo);
    expect(localSourceBoundary(join(worktree, "evals", "deep"))).toBe(worktree);
    expect(localSourceBoundary(join(root, "loose", "evals"))).toBe(join(root, "loose", "evals"));
  });
});

describe("bounded Git acquisition", () => {
  test("uppercase local URL schemes use read-only Git acquisition", async () => {
    const { staging, spec } = await fixture();
    const source = spec.sources[0];
    if (source.type !== "git") throw new Error("Expected Git fixture source");
    source.repository = source.repository.replace(/^file:/, "FILE:");
    const sources = await resolveSources(spec, {});
    await materializeSources(sources, staging, DEFAULT_LIMITS, {});
    expect(await readFile(join(staging, "project", "hello.txt"), "utf8")).toBe("hello\n");
    expect(await readdir(staging)).toEqual(["project"]);
  });
  test("source progress tracks actual local Git materialization in sorted ordinal order", async () => {
    const { root, staging, spec } = await fixture();
    spec.sources.push({ ...spec.sources[0], destination: "another" });
    const events: Record<string, unknown>[] = [];
    const listener = (message: unknown) => events.push(message as Record<string, unknown>);
    subscribe("allagents.workspace.progress", listener);
    try {
      const sources = await resolveSources(spec, {});
      await materializeSources(sources, staging, DEFAULT_LIMITS, {}, undefined, 42);
      expect(await readFile(join(staging, "another", "hello.txt"), "utf8")).toBe("hello\n");
      expect(await readFile(join(staging, "project", "hello.txt"), "utf8")).toBe("hello\n");
      expect(events).toEqual([
        { phase: "source-start", caseIndex: 42, sourceIndex: 1, sourceCount: 2 },
        { phase: "source-finished", caseIndex: 42, sourceIndex: 1, sourceCount: 2, outcome: "ok" },
        { phase: "source-start", caseIndex: 42, sourceIndex: 2, sourceCount: 2 },
        { phase: "source-finished", caseIndex: 42, sourceIndex: 2, sourceCount: 2, outcome: "ok" },
      ]);
      expect(JSON.stringify(events)).not.toContain(root);
    } finally {
      unsubscribe("allagents.workspace.progress", listener);
    }
  });
  test("immutable local acquisition preserves Git executable modes under a restrictive umask", async () => {
    const { repository, staging, spec, commit } = await fixture();
    const before = await readFile(join(repository, ".git", "index"));
    const sources = await resolveSources(spec, {});
    expect(sources[0].type === "git" && sources[0].commit).toBe(commit);
    const previousUmask = process.umask(0o077);
    try {
      await materializeSources(sources, staging, DEFAULT_LIMITS, {});
    } finally {
      process.umask(previousUmask);
    }
    const project = join(staging, "project");
    expect(await readFile(join(project, "hello.txt"), "utf8")).toBe("hello\n");
    expect(await readFile(join(project, "binary.bin"))).toEqual(Buffer.from([0, 1, 255]));
    if (process.platform === "win32")
      expect(
        (await exec("git", ["-C", project, "ls-files", "--stage", "--", "run.sh"])).stdout,
      ).toMatch(/^100755 /);
    else expect((await lstat(join(project, "run.sh"))).mode & 0o111).toBe(0o111);
    expect((await exec("git", ["-C", project, "status", "--porcelain"])).stdout).toBe("");
    expect((await exec("git", ["-C", project, "rev-parse", "HEAD"])).stdout.trim()).toBe(commit);
    expect((await exec("git", ["-C", project, "remote"])).stdout).toBe("");
    await writeFile(join(project, "hello.txt"), "private");
    expect(await readFile(join(repository, "hello.txt"), "utf8")).toBe("hello\n");
    expect(await readFile(join(repository, ".git", "index"))).toEqual(before);
  });
  test("equivalent request resolves once but preserves each source permissions", async () => {
    const { spec, repository, commit } = await fixture();
    const first = await resolveSources(spec, {});
    await writeFile(join(repository, "hello.txt"), "new");
    await exec("git", ["-C", repository, "commit", "-am", "second"]);
    const other = {
      ...spec,
      sources: spec.sources.map((source) => ({ ...source, permissions: "read-only" as const })),
    };
    const second = await resolveSources(other, {});
    expect(second[0].type === "git" && second[0].commit).toBe(commit);
    expect(first[0].permissions).toBe("all");
    expect(second[0].permissions).toBe("read-only");
  });
  test("rejects submodules before accepting Git objects", async () => {
    const { spec, repository, staging } = await fixture();
    await writeFile(
      join(repository, ".gitmodules"),
      '[submodule "escape"]\npath = escape\nurl = https://example.invalid/repo\n',
    );
    await exec("git", ["-C", repository, "add", ".gitmodules"]);
    await exec("git", ["-C", repository, "commit", "-m", "submodule"]);
    spec.sources[0] = {
      ...spec.sources[0],
      ref: (await exec("git", ["-C", repository, "rev-parse", "HEAD"])).stdout.trim(),
    } as (typeof spec.sources)[0];
    const sources = await resolveSources(spec, {});
    await expect(materializeSources(sources, staging, DEFAULT_LIMITS, {})).rejects.toThrow(
      "submodules",
    );
    expect(await readdir(staging)).toEqual([]);
  });
  test("rejects escaping symlinks and refuses byte overflow", async () => {
    const { spec, repository, staging } = await fixture();
    await symlink("../../outside", join(repository, "escape"));
    await exec("git", ["-C", repository, "add", "escape"]);
    await exec("git", ["-C", repository, "commit", "-m", "unsafe"]);
    spec.sources[0] = {
      ...spec.sources[0],
      ref: (await exec("git", ["-C", repository, "rev-parse", "HEAD"])).stdout.trim(),
    } as (typeof spec.sources)[0];
    const sources = await resolveSources(spec, {});
    await expect(materializeSources(sources, staging, DEFAULT_LIMITS, {})).rejects.toThrow(
      "symlink escapes",
    );
    const { spec: safe, staging: bounded } = await fixture();
    const valid = await resolveSources(safe, {});
    await expect(
      materializeSources(valid, bounded, { ...DEFAULT_LIMITS, maxDownloadBytes: 16 }, {}),
    ).rejects.toThrow("limit");
  });
  test("physical parent admission rejects before creating an oversized inode", async () => {
    const root = await temporary();
    const writer = await PhysicalWriter.create(root, 1);
    await expect(writer.file(join(root, "file"), "")).rejects.toThrow(
      "physical staging reservation",
    );
    expect(await readdir(root)).toEqual([]);
  });
  test("pre-abort does not create acquisition state", async () => {
    const { spec, staging } = await fixture();
    const signal = AbortSignal.abort(new Error("cancelled"));
    await expect(resolveSources(spec, {}, signal)).rejects.toThrow("cancelled");
    expect(await readdir(staging)).toEqual([]);
  });
  test("unavailable physical mount bound rejects before a Git writer starts", async () => {
    const root = await temporary();
    const fakeBin = join(root, "bin");
    await mkdir(fakeBin);
    const sentinel = join(root, "git-started");
    await writeFile(join(fakeBin, "git"), `#!/bin/sh\necho started > '${sentinel}'\nexit 1\n`, {
      mode: 0o700,
    });
    const original = process.env.PATH;
    process.env.PATH = fakeBin;
    try {
      await expect(
        materializeSources(
          [
            {
              type: "git",
              repository: "https://example.invalid/repository",
              ref: "main",
              commit: "0".repeat(40),
              destination: "project",
            },
          ],
          root,
          DEFAULT_LIMITS,
          {},
        ),
      ).rejects.toThrow("helper");
      expect(await readdir(root)).not.toContain("git-started");
    } finally {
      process.env.PATH = original;
    }
  });
  test("no-privileged-helper mode refuses helper invocation without spawning sudo", async () => {
    const previous = process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
    process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = "1";
    try {
      expect(await helperAvailable()).toBe(false);
      await expect(helperInvoke("acquire-tmpfs", ["/does-not-exist", "4096"])).rejects.toThrow(
        "forbidden",
      );
    } finally {
      if (previous === undefined) delete process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
      else process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = previous;
    }
  });
  test("external Git staging rejects symlinks, non-tmpfs, and excessive physical capacity", async () => {
    if (process.platform !== "linux") return;
    const { root, staging } = await fixture();
    await chmod(root, 0o700);
    await expect(verifyGitStagingRoot(root, DEFAULT_LIMITS)).rejects.toThrow("tmpfs");
    const linked = join(root, "linked");
    await symlink(root, linked);
    await expect(verifyGitStagingRoot(linked, DEFAULT_LIMITS)).rejects.toThrow("symlink");
    const candidate = await mkdtemp("/dev/shm/allagents-bounded-test-");
    roots.push(candidate);
    await chmod(candidate, 0o700);
    await expect(
      verifyGitStagingRoot(candidate, { ...DEFAULT_LIMITS, maxDownloadBytes: 4096 }),
    ).rejects.toThrow("exceeds source limits");
    const separate = await temporary();
    await chmod(separate, 0o700);
    const sentinel = join(root, "git-started");
    const bin = join(root, "bin");
    await mkdir(bin);
    await writeFile(join(bin, "git"), `#!/bin/sh\necho started > '${sentinel}'\nexit 1\n`, {
      mode: 0o700,
    });
    const previousPath = process.env.PATH;
    process.env.PATH = bin;
    try {
      await expect(
        materializeSources(
          [
            {
              type: "git",
              repository: "https://example.invalid/repository",
              ref: "main",
              commit: "0".repeat(40),
              destination: "project",
            },
          ],
          staging,
          DEFAULT_LIMITS,
          { ALLAGENTS_GIT_STAGING_ROOT: separate },
        ),
      ).rejects.toThrow("tmpfs");
      expect(await readdir(root)).not.toContain("git-started");
    } finally {
      process.env.PATH = previousPath;
    }
  });
  test("pre-mounted private tmpfs stages a real Git clone without a privileged helper", async () => {
    if (process.platform !== "linux") return;
    const { spec, staging } = await fixture();
    const mount = await statfs("/dev/shm", { bigint: true });
    const total = Number(mount.blocks * mount.bsize);
    if (!Number.isSafeInteger(total) || total > 100 * 1024 ** 3) return;
    const candidate = await mkdtemp("/dev/shm/allagents-bounded-test-");
    roots.push(candidate);
    await chmod(candidate, 0o700);
    const previous = process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
    process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = "1";
    try {
      const limits = {
        ...DEFAULT_LIMITS,
        maxDownloadBytes: Math.ceil(total / 2),
        maxExtractedBytes: Math.ceil(total / 2),
      };
      const sources = await resolveSources(spec, {});
      await materializeSources(sources, staging, limits, {
        ALLAGENTS_GIT_STAGING_ROOT: candidate,
      });
      expect(await readFile(join(staging, "project", "hello.txt"), "utf8")).toBe("hello\n");
      expect(await readdir(candidate)).toEqual([]);
      expect(await readdir(staging)).toEqual(["project"]);
    } finally {
      if (previous === undefined) delete process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
      else process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = previous;
    }
  });
  test("one bounded no-sudo mount stages two Git sources within the aggregate physical reservation", async () => {
    if (process.platform !== "linux") return;
    const { spec, staging } = await fixture();
    const mount = await statfs("/dev/shm", { bigint: true });
    const total = Number(mount.blocks * mount.bsize);
    if (!Number.isSafeInteger(total) || total > 100 * 1024 ** 3) return;
    const root = await mkdtemp("/dev/shm/allagents-bounded-two-sources-");
    roots.push(root);
    await chmod(root, 0o700);
    const previous = process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
    process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = "1";
    try {
      const limits = {
        ...DEFAULT_LIMITS,
        maxDownloadBytes: Math.floor(total / 2),
        maxExtractedBytes: Math.ceil(total / 2),
      };
      const original = spec.sources[0]!;
      const sources = await resolveSources(
        {
          sources: [
            { ...original, destination: "first" },
            { ...original, destination: "second" },
          ],
        },
        {},
      );
      await materializeSources(sources, staging, limits, {
        ALLAGENTS_GIT_STAGING_ROOT: root,
      });
      expect(await readFile(join(staging, "first", "hello.txt"), "utf8")).toBe("hello\n");
      expect(await readFile(join(staging, "second", "hello.txt"), "utf8")).toBe("hello\n");
      expect(await readdir(root)).toEqual([]);
    } finally {
      if (previous === undefined) delete process.env.ALLAGENTS_NO_PRIVILEGED_HELPER;
      else process.env.ALLAGENTS_NO_PRIVILEGED_HELPER = previous;
    }
  });
  test("staging reaper removes only dead marked children, preserving live and unmarked children", async () => {
    if (process.platform !== "linux") return;
    const root = await mkdtemp("/dev/shm/allagents-bounded-test-");
    roots.push(root);
    await chmod(root, 0o700);
    const fs = await statfs(root, { bigint: true });
    const total = Number(fs.blocks * fs.bsize);
    if (!Number.isSafeInteger(total) || total > 100 * 1024 ** 3) return;
    const limits = {
      ...DEFAULT_LIMITS,
      maxDownloadBytes: Math.ceil(total / 2),
      maxExtractedBytes: Math.ceil(total / 2),
    };
    const dead = join(root, "allagents-bounded-git-00000000-0000-0000-0000-000000000001");
    const live = join(root, "allagents-bounded-git-00000000-0000-0000-0000-000000000002");
    const unmarked = join(root, "allagents-bounded-git-00000000-0000-0000-0000-000000000003");
    for (const child of [dead, live, unmarked]) await mkdir(child, { mode: 0o700 });
    const identity = await processIdentity();
    for (const child of [dead, live])
      await atomicJson(join(child, ".allagents-owner.json"), {
        schemaVersion: 1,
        package: PACKAGE,
        kind: "bounded-git-acquisition",
        path: child,
        identity: child === dead ? { ...identity, boot: "previous-boot" } : identity,
      });
    const current = join(root, "allagents-bounded-git-00000000-0000-0000-0000-000000000004");
    await createGitStagingChild(root, limits, current);
    expect((await readdir(root)).sort()).toEqual([
      "allagents-bounded-git-00000000-0000-0000-0000-000000000002",
      "allagents-bounded-git-00000000-0000-0000-0000-000000000003",
      "allagents-bounded-git-00000000-0000-0000-0000-000000000004",
    ]);
    await removeGitStagingChild(root, current);
  });
});

async function fakeOras(
  root: string,
  manifest: Buffer,
  blobs: Record<string, string>,
  extra = "",
): Promise<string> {
  const path = join(root, "oras-fixture.cjs");
  await writeFile(
    path,
    `#!/usr/bin/env node\nconst fs=require('fs');const args=process.argv.slice(2);if(args[0]==='version'){console.log('Version: 1.3.0');process.exit(0);}const manifest=Buffer.from('${manifest.toString("base64")}','base64');const blobs=${JSON.stringify(blobs)};${extra}\nif(args[0]==='manifest'){if(args.includes('--descriptor'))process.stdout.write(JSON.stringify({digest:'${digest(manifest)}'}));else process.stdout.write(manifest);}else if(args[0]==='blob'){const ref=args[args.length-1];fs.appendFileSync(${JSON.stringify(join(root, "blob-calls"))},'call\\n');process.stdout.write(Buffer.from(blobs[ref.slice(ref.lastIndexOf('@')+1)]||'','base64'));}else process.exit(3);\n`,
    { mode: 0o700 },
  );
  if (process.platform === "win32") {
    // Windows cannot execute the script directly; a compiled launcher runs it with this Node.
    const executable = join(root, "oras-fixture.exe");
    const source = join(root, "oras-fixture.cs");
    await writeFile(source, windowsLauncher(process.execPath));
    const csc = join(
      process.env.SystemRoot ?? "C:\\Windows",
      "Microsoft.NET",
      "Framework64",
      "v4.0.30319",
      "csc.exe",
    );
    await exec(csc, ["/nologo", `/out:${executable}`, source]);
    return executable;
  }
  return path;
}
/** C# entry point that forwards its arguments, output and exit code to `<exe name>.cjs`. */
function windowsLauncher(node: string): string {
  return `using System;
using System.Diagnostics;
using System.Text;
using System.Threading.Tasks;
static class Launcher {
  static string Quote(string value) {
    if (value.Length > 0 && value.IndexOfAny(new[] { ' ', '\\t', '"' }) < 0) return value;
    var quoted = new StringBuilder("\\"");
    var slashes = 0;
    foreach (var c in value) {
      if (c == '\\\\') { slashes++; continue; }
      quoted.Append('\\\\', c == '"' ? slashes * 2 + 1 : slashes).Append(c);
      slashes = 0;
    }
    return quoted.Append('\\\\', slashes * 2).Append('"').ToString();
  }
  static int Main(string[] args) {
    var script = System.IO.Path.ChangeExtension(Process.GetCurrentProcess().MainModule.FileName, ".cjs");
    var line = new StringBuilder(Quote(script));
    foreach (var arg in args) line.Append(' ').Append(Quote(arg));
    var start = new ProcessStartInfo(${JSON.stringify(node)}, line.ToString()) {
      UseShellExecute = false,
      RedirectStandardOutput = true,
      RedirectStandardError = true,
    };
    using (var child = Process.Start(start)) {
      var output = child.StandardOutput.BaseStream.CopyToAsync(Console.OpenStandardOutput());
      var error = child.StandardError.BaseStream.CopyToAsync(Console.OpenStandardError());
      child.WaitForExit();
      Task.WaitAll(output, error);
      return child.ExitCode;
    }
  }
}
`;
}
function manifestFor(
  bytes: Buffer,
  title = "data.txt",
  size = bytes.length,
  mediaType = "application/octet-stream",
): Buffer {
  return Buffer.from(
    JSON.stringify({
      schemaVersion: 2,
      mediaType: "application/vnd.oci.image.manifest.v1+json",
      config: {
        mediaType: "application/vnd.oci.empty.v1+json",
        digest: digest(Buffer.from("{}")),
        size: 2,
      },
      layers: [
        {
          mediaType,
          digest: digest(bytes),
          size,
          annotations: { "org.opencontainers.image.title": title },
        },
      ],
    }),
  );
}

describe("OCI manifest and streaming defenses", () => {
  test("valid binary artifact has pinned provenance and exact bytes", async () => {
    const root = await temporary();
    const bytes = Buffer.from([0, 255, 12]);
    const manifest = manifestFor(bytes);
    const oras = await fakeOras(root, manifest, { [digest(bytes)]: bytes.toString("base64") });
    const staging = join(root, "staging");
    await mkdir(staging);
    const sources = await resolveSources(
      {
        sources: [
          {
            type: "oci",
            repository: "registry.example.test/fixture",
            tag: "test",
            destination: "data",
          },
        ],
      },
      { ALLAGENTS_ORAS_PATH: oras },
    );
    expect(sources[0].type === "oci" && sources[0].digest).toBe(digest(manifest));
    await materializeSources(sources, staging, DEFAULT_LIMITS, { ALLAGENTS_ORAS_PATH: oras });
    expect(await readFile(join(staging, "data", "data.txt"))).toEqual(bytes);
  });
  test.each(["../escape", "/escape", "a/../escape", "a\\escape", "C:/escape"])(
    "rejects malicious title %s before any blob fetch",
    async (title) => {
      const root = await temporary();
      const bytes = Buffer.from("x");
      const manifest = manifestFor(bytes, title);
      const oras = await fakeOras(root, manifest, { [digest(bytes)]: bytes.toString("base64") });
      const staging = join(root, "stage");
      await mkdir(staging);
      await expect(
        materializeSources(
          [
            {
              type: "oci",
              repository: "registry.test/fixture",
              digest: digest(manifest),
              destination: "data",
            },
          ],
          staging,
          DEFAULT_LIMITS,
          { ALLAGENTS_ORAS_PATH: oras },
        ),
      ).rejects.toThrow("containment");
      expect(await readdir(root)).not.toContain("blob-calls");
    },
  );
  test("declared overflow rejects before blob subprocess, lying stream is stopped and removed", async () => {
    const root = await temporary();
    const bytes = Buffer.alloc(1000, 65);
    const manifest = manifestFor(bytes);
    const oras = await fakeOras(root, manifest, { [digest(bytes)]: bytes.toString("base64") });
    const staging = join(root, "stage");
    await mkdir(staging);
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(manifest),
            destination: "data",
          },
        ],
        staging,
        { ...DEFAULT_LIMITS, maxExtractedBytes: 100 },
        { ALLAGENTS_ORAS_PATH: oras },
      ),
    ).rejects.toThrow("before blob");
    expect(await readdir(root)).not.toContain("blob-calls");
    const lying = manifestFor(bytes, "data.txt", 2);
    const liar = await fakeOras(root, lying, { [digest(bytes)]: bytes.toString("base64") });
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(lying),
            destination: "data",
          },
        ],
        staging,
        DEFAULT_LIMITS,
        { ALLAGENTS_ORAS_PATH: liar },
      ),
    ).rejects.toThrow("stream exceeds");
    expect(await readdir(join(staging, "data"))).toEqual([]);
  });
  test("rejects manifest and blob digest mismatches and unsupported archives", async () => {
    const root = await temporary();
    const bytes = Buffer.from("x");
    const manifest = manifestFor(bytes);
    const oras = await fakeOras(root, manifest, {
      [digest(bytes)]: Buffer.from("z").toString("base64"),
    });
    const staging = join(root, "stage");
    await mkdir(staging);
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(Buffer.from("wrong")),
            destination: "a",
          },
        ],
        staging,
        DEFAULT_LIMITS,
        { ALLAGENTS_ORAS_PATH: oras },
      ),
    ).rejects.toThrow("manifest digest mismatch");
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(manifest),
            destination: "b",
          },
        ],
        staging,
        DEFAULT_LIMITS,
        { ALLAGENTS_ORAS_PATH: oras },
      ),
    ).rejects.toThrow("blob size or digest mismatch");
    const archive = manifestFor(
      bytes,
      "file.tar",
      bytes.length,
      "application/vnd.oci.image.layer.v1.tar",
    );
    const archiveOras = await fakeOras(root, archive, {});
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(archive),
            destination: "c",
          },
        ],
        staging,
        DEFAULT_LIMITS,
        { ALLAGENTS_ORAS_PATH: archiveOras },
      ),
    ).rejects.toThrow("archives");
  });
  test("auth copy is private, is removed after failure, and emitted auth tokens are redacted", async () => {
    const root = await temporary();
    const manifest = manifestFor(Buffer.from("x"));
    const secret = "registry-secret-test";
    const auth = join(root, "auth.json");
    await writeFile(
      auth,
      JSON.stringify({
        auths: { "registry.test": { auth: Buffer.from(`user:${secret}`).toString("base64") } },
      }),
    );
    let checkPrivacy = "if((fs.statSync(p).mode&511)!==384)process.exit(4);";
    if (process.platform === "win32") {
      const icacls = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "icacls.exe");
      checkPrivacy = `const acl=require('node:child_process').execFileSync(${JSON.stringify(icacls)},[p],{encoding:'utf8'});${privateAclCheck}`;
    }
    const oras = await fakeOras(
      root,
      manifest,
      {},
      `if(args[0]==='manifest'){const p=args[args.indexOf('--registry-config')+1];fs.writeFileSync(${JSON.stringify(join(root, "copy-path"))},p);${checkPrivacy}process.stderr.write('${secret}');process.exit(5);}`,
    );
    const staging = join(root, "stage");
    await mkdir(staging);
    let error = "";
    try {
      await materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(manifest),
            destination: "a",
          },
        ],
        staging,
        DEFAULT_LIMITS,
        { ALLAGENTS_ORAS_PATH: oras, ALLAGENTS_ORAS_AUTH_FILE: auth },
      );
    } catch (caught) {
      error = String(caught);
    }
    expect(error).toContain("[redacted]");
    expect(error).not.toContain(secret);
    const copy = await readFile(join(root, "copy-path"), "utf8");
    await expect(lstat(copy)).rejects.toThrow();
  });
  test("aggregate limits span all configured sources", async () => {
    const root = await temporary();
    const bytes = Buffer.alloc(10, 1);
    const manifest = manifestFor(bytes);
    const oras = await fakeOras(root, manifest, { [digest(bytes)]: bytes.toString("base64") });
    const staging = join(root, "stage");
    await mkdir(staging);
    await expect(
      materializeSources(
        [
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(manifest),
            destination: "a",
          },
          {
            type: "oci",
            repository: "registry.test/fixture",
            digest: digest(manifest),
            destination: "b",
          },
        ],
        staging,
        { ...DEFAULT_LIMITS, maxExtractedBytes: 15 },
        { ALLAGENTS_ORAS_PATH: oras },
      ),
    ).rejects.toThrow("before blob");
  });
});

test("source process cancellation kills its process group and redacts credentials", async () => {
  const signal = AbortSignal.timeout(50);
  await expect(
    runSource(process.execPath, ["-e", "setInterval(()=>{},1000)"], {
      env: { PATH: process.env.PATH },
      channels: {},
      signal,
    }),
  ).rejects.toThrow();
  await expect(
    runSource(process.execPath, ["-e", 'process.stderr.write("secret-token");process.exit(1)'], {
      env: { PATH: process.env.PATH },
      channels: { ALLAGENTS_GIT_TOKEN: "secret-token" },
    }),
  ).rejects.toThrow("[redacted]");
});

test("source cancellation terminates a spawned descendant before it can write", async () => {
  const root = await temporary();
  const escaped = join(root, "escaped");
  const abort = new AbortController();
  const descendant = `setTimeout(() => require("node:fs").writeFileSync(process.argv[1], "escaped"), 500)`;
  const script = `const { spawn } = require("node:child_process"); spawn(process.execPath, ["-e", ${JSON.stringify(descendant)}, process.argv[1]], { stdio: "ignore" }); process.stdout.write("started\\n"); setInterval(() => {}, 1000);`;
  await expect(
    runSource(process.execPath, ["-e", script, escaped], {
      env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot },
      channels: {},
      signal: abort.signal,
      onChunk: async (bytes) => {
        if (bytes.includes("started")) abort.abort(new Error("stop source tree"));
      },
    }),
  ).rejects.toThrow("stop source tree");
  await new Promise((resolve) => setTimeout(resolve, 650));
  await expect(lstat(escaped)).rejects.toThrow();
});

test("private acquisition recovery removes only marked dead credential directories", async () => {
  const identity = await processIdentity();
  const dead = await mkdtemp(join(realpathSync.native(tmpdir()), "allagents-acquisition-"));
  roots.push(dead);
  const live = await mkdtemp(join(realpathSync.native(tmpdir()), "allagents-acquisition-"));
  roots.push(live);
  const malformed = await mkdtemp(join(realpathSync.native(tmpdir()), "allagents-acquisition-"));
  roots.push(malformed);
  await atomicJson(join(dead, ".allagents-owner.json"), {
    schemaVersion: 1,
    package: PACKAGE,
    kind: "source-acquisition",
    identity: { ...identity, pid: 2147483647 },
  });
  await writeFile(join(dead, "registry-auth.json"), "secret", { mode: 0o600 });
  await atomicJson(join(live, ".allagents-owner.json"), {
    schemaVersion: 1,
    package: PACKAGE,
    kind: "source-acquisition",
    identity,
  });
  await writeFile(join(malformed, ".allagents-owner.json"), "{}", { mode: 0o600 });
  await withPrivateAcquisition({}, async (root, env) => {
    if (process.platform === "win32") {
      expect(env.TEMP).toBe(root);
      expect(env.TMP).toBe(root);
      expect(env.USERPROFILE).toBe(root);
      const icacls = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "icacls.exe");
      const { stdout } = await exec(icacls, [root]);
      expect(stdout).not.toMatch(/\(I\)|Everyone|Authenticated Users|BUILTIN\\Users/i);
      expect(stdout).toMatch(/\(F\)/);
    } else expect((await lstat(root)).mode & 0o077).toBe(0);
  });
  await expect(lstat(dead)).rejects.toThrow();
  expect((await lstat(live)).isDirectory()).toBe(true);
  expect((await lstat(malformed)).isDirectory()).toBe(true);
});

test("private acquisition canonicalizes platform temp aliases and cleans its marked scratch", async () => {
  const root = await temporary();
  const physical = join(root, "physical");
  const alias = join(root, "platform-alias");
  await mkdir(physical);
  await symlink(physical, alias, process.platform === "win32" ? "junction" : "dir");
  const module = pathToFileURL(
    join(process.cwd(), "packages/workspace-core/src/sources/process.ts"),
  ).href;
  const code = `const {withPrivateAcquisition}=await import(${JSON.stringify(module)});let observed;await withPrivateAcquisition({},async(root,env)=>{observed=root;if(env.HOME!==root)throw Error('Environment escaped acquisition');});console.log(observed);`;
  const { stdout } = await exec(
    process.execPath,
    ["--import", tsx, "--input-type=module", "-e", code],
    {
      env: {
        ...process.env,
        TMPDIR: alias,
        ...(process.platform === "win32" ? { TEMP: alias, TMP: alias } : {}),
      },
    },
  );
  expect(stdout.trim().startsWith(`${physical}${sep}`)).toBe(true);
  expect(await readdir(physical)).toEqual([]);
});
