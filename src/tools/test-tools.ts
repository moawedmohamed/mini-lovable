import { getProjectInfo } from "./GetProjectInfo.js";

async function testTools() {
    const result = await getProjectInfo.invoke({ projectPath: process.cwd() });
    console.log("Tool result:", result);
}

testTools().catch(console.error);
