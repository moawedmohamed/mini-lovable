import { ChatOllama } from "@langchain/ollama";
import { env } from "../config/env.js";
import { getProjectInfo } from "../tools/GetProjectInfo.js";
import { readFileFromProject } from "../tools/readProjectFiles.js";
import { listProjectFiles } from "../tools/listProjectfiles.js";
import { createProjectFile } from "../tools/createProjectFile.js";
import { updateProjectFile } from "../tools/updateProjectFile.js";
import { runBuildProject } from "../tools/runBuildProject.js";
import path from "node:path";
import { stat } from "node:fs/promises";
import { realpath } from "node:fs/promises";

export const model = new ChatOllama({
    baseUrl: env.OLLAMA_BASE_URL,
    model: env.OLLAMA_MODEL
})

export async function createToolList(workspace: string) {
    const resolvedworkspace = path.resolve(workspace)
    const correctpath = await realpath(resolvedworkspace);
                                
    const isDir = await stat(correctpath)
    if (isDir.isDirectory() === false) {
        throw new Error(`The path "${correctpath}" is not a directory.`);
    }

    const tools = [
        getProjectInfo(correctpath),
        listProjectFiles(correctpath),
        readFileFromProject(correctpath),
        createProjectFile(correctpath),
        updateProjectFile(correctpath),
        runBuildProject(correctpath),
    ];
    return tools;
}
export async function createModelWithTools(workspace: string) {
    const tools = await createToolList(workspace);

    return model.bindTools(tools);
}


