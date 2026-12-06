import { ChatOllama } from "@langchain/ollama";
import { env } from "../config/env.js";
import { getProjectInfo } from "../tools/GetProjectInfo.js";
import { readFileFromProject } from "../tools/readProjectFiles.js";
import { listProjectFiles } from "../tools/listProjectfiles.js";
import { createProjectFile } from "../tools/createProjectFile.js";
import { updateProjectFile } from "../tools/updateProjectFile.js";
import { runBuildProject } from "../tools/runBuildProject.js";

export const model = new ChatOllama({
    baseUrl: env.OLLAMA_BASE_URL,
    model: env.OLLAMA_MODEL
})

const workspace = process.cwd();

export const tools = [
    getProjectInfo,
    listProjectFiles,
    readFileFromProject(workspace),
    createProjectFile(workspace),
    updateProjectFile(workspace),
    runBuildProject(workspace),
];

export const modelWithTools = model.bindTools(tools);

