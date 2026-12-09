# My Mini Lovable

A minimal, autonomous coding agent inspired by Lovable. It runs on top of
[LangChain](https://js.langchain.com/) + [LangGraph](https://langchain-ai.github.io/langgraphjs/)
and is powered by a local [Ollama](https://ollama.com/) model.

Given a natural-language prompt and a workspace directory, the agent can inspect
a project, list and read files, create and update files, and run build scripts —
then report back a short summary of what it changed.

## Features

- **Autonomous agent loop** built with `createAgent` from LangGraph.
- **Workspace-scoped file tools** with path-traversal protection.
- **File operations**: list, read, create, and update project files.
- **Build runner** that executes `package.json` scripts via the declared package manager.
- **Project introspection** via `package.json` (name, dependencies, devDependencies).
- **One-shot or interactive mode** via the CLI.
- **Conversation memory** backed by LangGraph's `MemorySaver` checkpointer.

## Tech Stack

- TypeScript (ESM, `nodenext`)
- LangChain / LangGraph
- Ollama (`@langchain/ollama`) as the default model provider
- Zod for tool schemas and environment validation
- Vitest for testing
- pnpm as the package manager

## Requirements

- Node.js (ESM support)
- [pnpm](https://pnpm.io/)
- A running [Ollama](https://ollama.com/) instance with a model pulled
  (e.g. `ollama pull llama3`)

## Setup

Install dependencies:

```bash
pnpm install
```

Create a `.env` file in the project root:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3
AGENT_MAX_ITERATIONS=20
```

| Variable               | Required | Description                                          |
| ---------------------- | -------- | ---------------------------------------------------- |
| `OLLAMA_BASE_URL`      | yes      | Base URL of the Ollama server.                        |
| `OLLAMA_MODEL`         | yes      | Ollama model name to use.                            |
| `AGENT_MAX_ITERATIONS` | no       | Max agent iterations (defaults to `20`).             |

## Usage

Run the agent from source with `tsx`:

```bash
pnpm tsx src/index.ts "Add a README to the project" --dir ./some-project
```

### Options

| Flag                  | Description                                              |
| --------------------- | -------------------------------------------------------- |
| `--dir`, `-d <path>`  | Workspace directory to operate on (default: cwd).        |
| `--interactive`, `-i` | Enter interactive (REPL-style) mode.                     |
| `--help`, `-h`        | Show usage information.                                  |

### Examples

One-shot prompt against another directory:

```bash
pnpm tsx src/index.ts "Create a simple Express server" -d ../my-app
```

Interactive mode:

```bash
pnpm tsx src/index.ts --interactive
```

In interactive mode, type `exit` to quit.

## Project Structure

```
src/
  index.ts              # CLI entry point and agent loop
  config/env.ts         # Zod-validated environment config
  llm/model.ts          # Ollama model + tool-wiring
  cli/index.ts          # (reserved)
  tools/
    GetProjectInfo.ts   # Reads package.json metadata
    ListProjectfiles.ts # Lists project files (skips node_modules, dist, ...)
    readProjectFiles.ts # Reads a file from the workspace
    createProjectFile.ts# Creates a new file (+ parent dirs)
    updateProjectFile.ts# Overwrites an existing file
    runBuildProject.ts  # Runs a package.json script
    path-utils.ts       # Workspace path-traversal guard
    *.test.ts           # Tool tests
```

## Tools

The agent is given the following tools. All file paths are relative to the
workspace root and are validated to stay inside it.

| Tool                  | Purpose                                                    |
| --------------------- | ---------------------------------------------------------- |
| `GetProjectInfo`      | Returns project name and dependencies from `package.json`. |
| `ListProjectFiles`    | Lists files, skipping generated/dependency directories.    |
| `readFileFromProject` | Reads a file's contents.                                   |
| `createProjectFile`   | Creates a new file (fails if it already exists).           |
| `updateProjectFile`   | Overwrites an existing file (fails if missing).            |
| `runBuildProject`     | Runs a named script from `package.json`.                   |

## Safety

- Absolute file paths are rejected.
- All paths are resolved and verified to remain inside the workspace.
- Symlinks are resolved before writing, and outside-the-workspace targets are refused.
- Listings skip `node_modules`, `.git`, `dist`, `build`, `out`, `coverage`, `.next`, `.cache`, and `.turbo`.

## Testing

```bash
pnpm test        # run once
pnpm test:watch  # watch mode
```

## License

ISC
