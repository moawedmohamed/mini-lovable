import { tool } from "@langchain/core/tools";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

export const getProjectInfo = (workspace: string) => tool(
    async () => {
        const packagePath = path.join(workspace, "package.json");
        try {
            const packageJson = await readFile(packagePath, "utf-8");
            const packageData = JSON.parse(packageJson) as {
                name?: string;
                dependencies?: Record<string, string>;
                devDependencies?: Record<string, string>;
            };
            return JSON.stringify({
                name: packageData.name,
                dependencies: packageData.dependencies ?? {},
                devDependencies: packageData.devDependencies ?? {},
            });
        } catch (error) {
            console.error("Error reading package.json:", error);
            throw new Error("Failed to read package.json");
        }
    },
    {
        name: "GetProjectInfo",
        description:
            "Get information about the project in the workspace. Returns a JSON object with the project name and dependencies.",
        schema: z.object({}),
    },
);
