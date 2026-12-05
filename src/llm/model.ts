import { ChatOllama } from "@langchain/ollama";
import { env } from "../config/env.js";
import { getProjectInfo } from "../tools/GetProjectInfo.js";


export const model = new ChatOllama({
    baseUrl: env.OLLAMA_BASE_URL,
    model: env.OLLAMA_MODEL
})

export const modelWithTools = model.bindTools([
    getProjectInfo
])

