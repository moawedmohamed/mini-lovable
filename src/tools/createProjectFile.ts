import { tool } from "@langchain/core/tools";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import z from "zod";
import { isOutsideWorkspace } from "./path-utils.js";

async function nearestExistingPath(target: string): Promise<string> {
    let current = target;
    while (true) {
        try {
            return await realpath(current);
        } catch (error) {
            if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
                throw error;
            }
            const parent = path.dirname(current);
            if (parent === current) {
                return current;
            }
            current = parent;
        }
    }
}

export const createProjectFile = (workspace: string) => tool(
    async ({ filePath, content }) => {
        const workspacePath = await realpath(workspace);

        if (path.isAbsolute(filePath)) {
            throw new Error("File path must be relative");
        }
        const resolvedFilePath = path.resolve(workspacePath, filePath);
        if (isOutsideWorkspace(workspacePath, resolvedFilePath) ||
            resolvedFilePath === workspacePath
        ) {
            throw new Error("File path is outside the workspace");
        }
        const parentDir = path.dirname(resolvedFilePath);
        const existingAncestor = await nearestExistingPath(parentDir);
        if (isOutsideWorkspace(workspacePath, existingAncestor)) {
            throw new Error("Parent directory is outside the workspace");
        }
        await mkdir(parentDir, { recursive: true });
        const safeParentDir = await realpath(parentDir);
        if (isOutsideWorkspace(workspacePath, safeParentDir)) {
            throw new Error("Parent directory is outside the workspace");
        }
        const safeFilePath = path.join(safeParentDir, path.basename(resolvedFilePath));
        await writeFile(safeFilePath, content, { encoding: "utf-8", flag: "wx" });
        return JSON.stringify({
            filePath: resolvedFilePath,
            message: "File created successfully",
        });
    }
    ,
    {
        name: "createProjectFile",
        description: "Creates a new file in the project workspace with the specified content, creating any missing parent directories",
        schema: z.object({
            filePath: z.string().describe("The relative path to the new file within the project workspace"),
            content: z.string().describe("The content to write into the new file"),
        }),
    },

)
