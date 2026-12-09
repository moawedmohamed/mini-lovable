import { tool } from "@langchain/core/tools";
import { realpath, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import z from "zod";
import { isOutsideWorkspace } from "./path-utils.js";

export const updateProjectFile = (workspace: string) => tool(
    async ({ filePath, content }) => {
        const workspacePath = await realpath(workspace);

        // 2. Reject absolute paths
        if (path.isAbsolute(filePath)) {
            throw new Error("File path must be relative");
        }
        try {
            const resolvedFilePath = await realpath(path.resolve(workspacePath, filePath));
            const status = await stat(resolvedFilePath);
            if (!status.isFile()) {
                throw new Error("The specified path is not a file");
            }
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
            await writeFile(safeFilePath, content, { encoding: "utf-8", flag: "w" });
            return JSON.stringify({
                filePath: resolvedFilePath,
                message: "File updated successfully",
            });
        } catch (error: any) {
            if (
                error instanceof Error &&
                "code" in error &&
                error.code === "ENOENT"
            ) {
                throw new Error(`File does not exist: ${filePath}`);
            }

            throw error;
        }
    }
    ,
    {
        name: "updateProjectFile",
        description: "Updates an existing file in the project workspace with the specified content",
        schema: z.object({
            filePath: z.string().describe("The relative path to the file to update within the project workspace"),
            content: z.string().describe("The new content to write into the file"),
        }),
    },

)

