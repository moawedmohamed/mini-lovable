# Future Plans

Ideas and roadmap for evolving My Mini Lovable from a minimal coding agent into
a more capable, safe, and pleasant autonomous assistant.

## Model & Agent

- [ ] **Multi-provider support** — wire up `@langchain/openai` and
      `@langchain/anthropic` (already installed) behind a provider abstraction so
      users can switch models via an env var.
- [ ] **Configurable system prompt** — load the agent prompt from a file instead
      of hardcoding it in `src/index.ts`.
- [ ] **Enforce `AGENT_MAX_ITERATIONS`** — it is validated in config but not yet
      applied; pass it to the agent as a recursion/step limit.
- [ ] **Streaming responses** — stream tokens and tool calls to the console for
      better feedback during long runs.
- [ ] **Planner / executor split** — a planning step that breaks tasks into
      steps, then an executor that runs them, to improve reliability.
- [ ] **Self-verification loop** — automatically re-read changed files and re-run
      build/tests until green or iteration budget is hit.

## Tools

- [ ] **Delete / rename file** tools with the same workspace-safety guarantees.
- [ ] **Search tools** — grep/glob content and filename search across the project.
- [ ] **Run arbitrary commands** (opt-in, sandboxed) beyond `package.json` scripts.
- [ ] **Git integration** — status, diff, and commit helpers.
- [ ] **Apply-patch / diff-based edits** instead of whole-file overwrites to
      reduce token usage and avoid clobbering unrelated changes.
- [ ] **Test runner tool** distinct from build (e.g. `pnpm test`).
- [ ] **Directory-aware listing filters** and configurable ignore patterns.

## CLI & UX

- [ ] **Proper `bin` entry + shebang** so it runs as `mini-lovable` after install.
- [ ] **Real REPL** using `node:readline/promises` with history, multiline input,
      and slash commands (`/help`, `/reset`, `/model`).
- [ ] **Persistent threads** — resume a conversation from a saved `thread_id`.
- [ ] **Rich output** — colors, spinners, and formatted tool-call summaries.
- [ ] **Dry-run / plan-only mode** that previews changes before applying them.
- [ ] **Confirmation prompts** for destructive operations (delete, overwrite).

## Safety & Reliability

- [ ] **Workspace allowlist / denylist** for paths and commands.
- [ ] **Sandbox command execution** (container or restricted shell).
- [ ] **Structured logging** and an optional log file for debugging runs.
- [ ] **Graceful error handling** with retries for transient model/tool failures.
- [ ] **Token & cost budgeting** with clear warnings as limits approach.

## Testing & Quality

- [ ] Increase coverage for `runBuildProject`, `GetProjectInfo`, and the CLI arg
      parser (`getArgumentPrompt`).
- [ ] Add integration tests that run the agent against a fixture project with a
      mock model.
- [ ] Add linting/formatting (ESLint/Prettier or Biome) and a CI workflow.
- [ ] Add a `typecheck` script and run it in CI.

## Docs & Distribution

- [ ] Add `.env.example` documenting all supported variables.
- [ ] Publish as an npm package with a clean `bin` and prebuilt output.
- [ ] Add usage examples and a short demo (GIF/asciinema).
- [ ] Add a `LICENSE` file matching the declared ISC license.

## Stretch Goals

- [ ] **Web UI** (small local frontend) to chat with the agent and diff changes.
- [ ] **Multi-agent collaboration** (planner, coder, reviewer).
- [ ] **Project templates / scaffolding** for common stacks.
- [ ] **Plugin system** for custom tools.
