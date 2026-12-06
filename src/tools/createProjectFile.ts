import { tool } from "@langchain/core/tools";
import { realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import z from "zod";
import { isOutsideWorkspace } from "./path-utils.js";
export const createProjectFile = (workspace: string) => tool(
    async ({ filePath, content }) => {
        const workspacePath = await realpath(workspace);

        // 2. Reject absolute paths
        if (path.isAbsolute(filePath)) {
            throw new Error("File path must be relative");
        }
        const resolvedFilePath = path.resolve(workspacePath, filePath);
        if (isOutsideWorkspace(workspacePath, resolvedFilePath) ||
            resolvedFilePath === workspacePath
        ) {
            throw new Error("File path is outside the workspace");
        }
        const parentDir = await realpath(path.dirname(resolvedFilePath));
        if (isOutsideWorkspace(workspacePath, parentDir)) {
            throw new Error("Parent directory is outside the workspace");
        }
        const safeFilePath = path.join(parentDir, path.basename(resolvedFilePath));
        await writeFile(safeFilePath, content, { encoding: "utf-8", flag: "wx" });
        return JSON.stringify({
            filePath: resolvedFilePath,
            message: "File created successfully",
        });
    }
    ,
    {
        name: "createProjectFile",
        description: "Creates a new file in the project workspace with the specified content",
        schema: z.object({
            filePath: z.string().describe("The relative path to the new file within the project workspace"),
            content: z.string().describe("The content to write into the new file"),
        }),
    },

)
