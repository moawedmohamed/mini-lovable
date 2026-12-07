import { createAgent, HumanMessage } from "langchain";
import { model, createToolList } from "./llm/model.js";
import { argv } from "node:process";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MemorySaver } from "@langchain/langgraph";
import { env } from "./config/env.js";

const systemPrompt = [
    "You are mini-lovable, an autonomous coding agent.",
    "You can inspect the project, list and read files, create and update files, and run build scripts.",
    "All file paths passed to tools must be relative to the workspace root.",
    "Read a file before editing it, and run the relevant build script after making changes to verify them.",
    "When the task is complete, reply with a short summary of what you changed.",
].join(" ");
export function getArgumentPrompt() {
    let workspace = process.cwd();
    let interactive = false;
    let help = false;

    const promptParts: string[] = [];
    const args = argv.slice(2)
    for (let i = 0; i < args.length; i++) {
        const arg = args[i] as string;
        if (arg === "--dir" || arg === "-d") {
            const dir = args[i + 1];

            if (!dir || dir.startsWith("-")) {
                throw new Error("--dir option requires a path argument.");
            }
            i++;
            workspace = path.resolve(dir);
        } else if (arg === "--help" || arg === "-h") {
            help = true
        } else if (arg === "--interactive" || arg === "-i") {
            interactive = true;
        } else {
            promptParts.push(arg);
        }
    }
    const prompt = promptParts.join(" ").trim();
    return { prompt, workspace, interactive, help };
}

function reportError(error: unknown) {
    if (error instanceof Error && error.name === "GraphRecursionError") {
        console.error(
            `Stopped: reached the maximum of ${env.AGENT_MAX_ITERATIONS} iterations.`,
        );
    } else {
        console.error(error);
    }
    process.exitCode = 1;
}

async function main() {
    const threadId = randomUUID();
    const { prompt, help, interactive, workspace } = getArgumentPrompt();
    if (help) {
        console.log("Usage: node index.js [options] [prompt]");
        console.log("Options:");
        console.log("  --dir, -d <path>       Specify the workspace directory (default: current directory)");
        console.log("  --interactive, -i      Enter interactive mode");
        console.log("  --help, -h             Show this help message");
        return
    }
    const tools = await createToolList(workspace);
    const checkpointer = new MemorySaver()
    const agent = createAgent({
        model,
        tools,
        systemPrompt,
        checkpointer
    });

    async function runAgent(prompt: string) {
        const result = await agent.invoke({
            messages: [new HumanMessage(prompt)],

        },
            {
                configurable: {
                    thread_id: threadId
                },
                recursionLimit: env.AGENT_MAX_ITERATIONS * 2 + 5,
            },
        )
        return result.messages.at(-1)?.content ?? "";
    }
    if (interactive) {
        const readline = await import("node:readline");
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        console.log("Entering interactive mode. Type 'exit' to quit.");
        rl.on("line", async (input) => {
            if (!input.trim()) return
            if (input.trim().toLowerCase() === "exit") {
                rl.close();
                return;
            }
            try {
                const response = await runAgent(input);
                console.log(response);
            } catch (error) {
                reportError(error);
            }
        }

        );
    }
    else if (prompt) {
        const content = await runAgent(prompt);
        console.log(content);
    } else {
        console.log("No prompt provided. Use --help for usage information.");
    }
}
main().catch(reportError);
