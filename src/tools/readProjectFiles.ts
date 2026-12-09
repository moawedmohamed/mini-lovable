import { tool } from "@langchain/core/tools";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
export function readFileFromProject(workspacePath: string) {
    return tool(
        async ({ filePath }) => {
            const root = await realpath(workspacePath);
            const target = path.resolve(root, filePath);
            const relativePath = path.relative(root, target);
            if (
                relativePath.startsWith("..") ||
                path.isAbsolute(relativePath)
            ) {
                throw new Error("File path is outside the workspace");
            }

            const actualPath = await realpath(target);
            const actualRelativePath = path.relative(root, actualPath);
            if (
                actualRelativePath.startsWith("..") ||
                path.isAbsolute(actualRelativePath)
            ) {
                throw new Error("File path is outside the workspace");
            }
            const content = await readFile(actualPath, "utf-8");
            return JSON.stringify({
                filePath: actualRelativePath,
                content,
            });
        },
        {
            name: "readFileFromProject",
            description: "Reads the content of a file from the project workspace",
            schema: z.object({
                filePath: z.string().describe("The relative path to the file within the project workspace"),
            }),
        }
    )
}


