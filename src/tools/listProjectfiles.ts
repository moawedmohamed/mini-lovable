import { tool } from "@langchain/core/tools";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const IGNORED_DIRS = new Set([
    "node_modules",
    ".git",
    "dist",
    "build",
    "out",
    "coverage",
    ".next",
    ".cache",
    ".turbo",
]);

async function walk(
    dir: string,
    root: string,
    recursive: boolean,
    maxDepth: number,
    depth = 0,
): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
        if (entry.isSymbolicLink()) continue;

        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            if (!recursive || depth >= maxDepth) continue;
            if (IGNORED_DIRS.has(entry.name)) continue;
            files.push(...(await walk(fullPath, root, recursive, maxDepth, depth + 1)));
        } else if (entry.isFile()) {
            files.push(path.relative(root, fullPath).split(path.sep).join("/"));
        }
    }

    return files;
}

export const listProjectFiles = tool(
    async ({ projectPath, recursive, maxDepth }) => {
        try {
            const files = await walk(projectPath, projectPath, recursive, maxDepth);
            files.sort();
            return JSON.stringify({
                projectPath,
                count: files.length,
                files,
            });
        } catch (error) {
            console.error("Error listing project files:", error);
            throw new Error("Failed to list project files");
        }
    },
    {
        name: "ListProjectFiles",
        description:
            "List the files in a project directory. Skips common generated or dependency folders such as node_modules, .git, dist and build. Returns a JSON object with the project path, file count and relative file paths.",
        schema: z.object({
            projectPath: z.string().describe("The path to the project directory."),
            recursive: z
                .boolean()
                .optional()
                .default(true)
                .describe("Whether to descend into subdirectories. Defaults to true."),
            maxDepth: z
                .number()
                .int()
                .positive()
                .optional()
                .default(10)
                .describe("Maximum directory depth to descend when recursive. Defaults to 10."),
        }),
    },
);
