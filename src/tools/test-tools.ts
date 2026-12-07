import { getProjectInfo } from "./GetProjectInfo.js";

async function testTools() {
    const result = await getProjectInfo(process.cwd()).invoke({});
    console.log("Tool result:", result);
}

testTools().catch(console.error);
