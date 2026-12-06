import { createAgent, HumanMessage } from "langchain";
import { model, tools } from "./llm/model.js";

const systemPrompt = [
    "You are mini-lovable, an autonomous coding agent.",
    "You can inspect the project, list and read files, create and update files, and run build scripts.",
    "All file paths passed to tools must be relative to the workspace root.",
    "Read a file before editing it, and run the relevant build script after making changes to verify them.",
    "When the task is complete, reply with a short summary of what you changed.",
].join(" ");

export const agent = createAgent({
    model,
    tools,
    systemPrompt,
});

export async function runAgent(prompt: string) {
    const result = await agent.invoke({
        messages: [new HumanMessage(prompt)],
    });

    return result.messages.at(-1)?.content ?? "";
}

const prompt = process.argv.slice(2).join(" ").trim();

if (prompt) {
    runAgent(prompt)
        .then((content) => {
            console.log(content);
        })
        .catch((error) => {
            console.error(error);
            process.exitCode = 1;
        });
}
