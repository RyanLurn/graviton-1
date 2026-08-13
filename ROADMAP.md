# Graviton roadmap

Last updated: 2026-08-13

This file tracks architecture decisions and the milestone plan for Graviton
(`gvt`). Update it as we go — check off milestones, add new ones, and note
decisions as they're made so we don't lose context between sessions.

## Architecture decisions (locked in)

- **Sandbox = Deno permissions, not containers/VMs.** Cross-platform
  (Linux/Mac/Windows) without needing WSL, nested virtualization, or
  per-OS sandbox implementations. One layer of defense; acceptable for now
  given LLM alignment, revisit if needed later.
- **No arbitrary subprocess spawning from the sandbox.** The agent's
  generated TypeScript runs under Deno with no `--allow-run` for arbitrary
  binaries. This closes off privilege escalation via spawning
  Node/Python/Bun/Deno itself, and avoids the unbounded attack surface of
  tools like git (hooks) and pnpm (lifecycle scripts).
- **`gvtool` is the one broker binary the sandbox is allowed to run.**
  Deno's `--allow-run` is scoped to exactly `gvtool`. `gvtool` runs
  _outside_ the sandbox with full host permissions, but its safety property
  is a fixed, human-authored API surface (subcommands), not OS-level
  permission restriction. Each subcommand is threat-modeled individually
  (e.g. `gvtool build` may run `pnpm dlx vite build` instead of trusting
  `pnpm run build`, since the agent controls `package.json` scripts).
- **`gvt`, `gvtool` are both plain Node.js CLIs**, not Deno. Deno is only
  the sandbox runtime for agent-generated code, never Graviton's own code.
- **`gvt`'s own file/process permissions**: scope file IO to the invocation
  directory, restrict `--allow-run` to `gvtool` by name (not just PATH
  hygiene), decide on `--allow-env` policy (likely deny-by-default).
  Still needs hardening — see Phase 2.
- **Error handling**: no throwing. Every fallible operation returns
  `Result<D, E>` from `@repo/result`, where `E extends AppError<string>`
  from `@repo/error`. One `AppError` subtype per distinct failure mode.
- **`gvt`'s UI**: Vercel AI SDK's `@ai-sdk/tui` (`runAgentTUI`) wrapping a
  `ToolLoopAgent` from `ai`. Gives us interactive terminal rendering,
  markdown, tool-call display, and human-in-the-loop tool approval
  (`toolApproval` on `ToolLoopAgent`) for free. We do **not** use their
  `experimental_sandbox`/`Experimental_SandboxSession` abstraction — our
  Deno execution is just a plain `tool()` like any other.
- **`gvtool`'s output**: no ANSI colors, no interactivity, no incremental
  streaming — buffer the whole operation, emit once. Two modes: plain text
  (human-readable) and `--json` (structured, for the agent/gvt to parse
  deterministically).
- **Model provider (dev)**: Groq via `@ai-sdk/groq`, model
  `openai/gpt-oss-120b`. Fast and free, good for iteration. Will add
  better/production models later — provider should stay swappable.
- **Monorepo conventions**: pnpm workspace, `tsdown` for builds (
  `createLibConfig` for libraries — unbundled, multi-entry;
  `createCliConfig` for CLI apps — single entry, bundled, `exports: false`
  since CLIs are leaf binaries, not importable libraries), Oxlint/Oxfmt (no
  ESLint/Prettier), no root `tsconfig.json` (one per package, tool-specific
  config lives in that tool's own config file).

## Repo layout so far

```
configs/
  tsdown/         createLibConfig, createCliConfig
  typescript/     base.json, node.json
libs/
  error/          AppError<Code>, BaseError, UnexpectedError
  result/         Result<D,E>, ok(), err()
apps/
  gvt/            smoke-test build: ToolLoopAgent + runAgentTUI + dummy ping tool
```

## Milestones

### Phase 0 — Foundations (done)

- [x] Monorepo scaffold, tsdown lib/CLI configs, error/result libs
- [x] `apps/gvt` skeleton: `ToolLoopAgent` + `runAgentTUI` + dummy `ping`
      tool, builds and runs end-to-end against Groq

### Phase 1 — Real Deno sandbox tool

- [ ] Define the "Deno tool" for `gvt`: agent writes TS as a string, tool
      writes it to a temp file, spawns `deno run` with a locked-down
      permission set, captures stdout/stderr/exit code, returns to the agent
- [ ] Decide and implement `gvt`'s exact default Deno permission flags
      (`--allow-read`, `--allow-write` scoped to invocation dir,
      `--allow-run=gvtool` only, `--allow-env` policy, `--allow-net` policy)
- [ ] Test symlink-escape behavior for scoped read/write (does Deno treat
      the symlink path or the resolved path as in-scope?)
- [ ] Exclude `.git/hooks`, `.git/config`, and other sensitive paths from
      raw sandbox write access even within the scoped directory
- [ ] Wire `toolApproval` so the Deno-run tool (and later `gvtool` calls)
      prompt for human confirmation by default, at least for
      writes/anything not obviously read-only

### Phase 2 — `gvtool` broker

- [ ] Scaffold `apps/gvtool` (Node CLI, no interactive UI, plain +
      `--json` output modes)
- [ ] Design the `Result`-shaped internal API, serialized to flat JSON at
      the CLI boundary
- [ ] First subcommand: something trivial end-to-end (e.g. `gvtool ping`)
      to prove the sandboxed Deno code can invoke it via `Deno.Command`
- [ ] Threat-model and implement `gvtool git <...>` subset (block hook
      manipulation, `core.hooksPath`, etc.)
- [ ] Threat-model and implement `gvtool build`/`gvtool <pnpm-ish
    commands>`, avoiding `pnpm run <script>` where scripts are
      agent-controlled

### Phase 3 — Agent loop for real work

- [ ] Real system instructions for Graviton as a coding agent (not the
      smoke-test placeholder)
- [ ] Multi-turn project context: how does the agent learn about the repo
      it's working in (file listing, README, etc.) without us hand-rolling
      too much prompt-stuffing?
- [ ] Config/secrets handling: replace `node --env-file=.env` with a real
      config location (XDG config dir or similar), so `gvt` works from any
      project directory, not just this repo

### Phase 4 — Hardening & polish

- [ ] Full permission audit of `gvt`'s Deno invocation against the Phase 1
      decisions
- [ ] `gvtool` subcommand coverage review — anything still forcing the
      agent to want raw subprocess access?
- [ ] Packaging/distribution story (npm publish? single install script?)

## Open questions (not yet decided)

- Exact default Deno permission flag set (Phase 1)
- Where `gvt` config/secrets should live on disk
- Whether `gvtool` needs any allowlist config file vs. fully hardcoded
  subcommands
- Packaging/distribution approach
