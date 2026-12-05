import { model } from "./model.js";
async function testConnection() {
    try {
        const response = await model.invoke(
            "Explain what a React component is in two sentences."
        );

        console.log("Model response:");
        console.log(response.content);
    } catch (error) {
        console.error("Failed to connect to Ollama:", error);
    }
}

testConnection();
