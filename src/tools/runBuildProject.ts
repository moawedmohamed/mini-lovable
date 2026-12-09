import { tool } from "@langchain/core/tools";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import z from "zod";

export const runBuildProject = (workspace: string) => tool(
    async ({ scriptName }) => {
        const workspacePath = path.resolve(workspace);
        const packageJsonPath = path.join(
            workspacePath,
            "package.json"
        );

        // 1. Read package.json
        const packageJsonContent = await readFile(
            packageJsonPath,
            "utf-8"
        );

        const packageJson = JSON.parse(packageJsonContent);

        // 2. Get the requested script
        const script = packageJson.scripts?.[scriptName];

        if (!script) {
            return JSON.stringify({
                success: false,
                error: `Script "${scriptName}" does not exist in package.json`,
                availableScripts: Object.keys(packageJson.scripts ?? {}),
            });
        }

        const packageManager = packageJson.packageManager?.split("@")[0] ?? "npm"; // Default to npm if not specified
        return new Promise<string>((resolve) => {
            const child = spawn(
                packageManager,
                ["run", scriptName],
                {
                    cwd: workspacePath,
                    shell: false,
                    windowsHide: true,
                }
            );
            let output = ""
            const MAX_OUTPUT_SIZE = 20_000;
            const appendOutput = (data: Buffer) => {
                output += data.toString();
                if (output.length > MAX_OUTPUT_SIZE) {
                    output = output.slice(-MAX_OUTPUT_SIZE); // Keep only the last 20,000 characters

                };
            }
            child.stdout.on("data", appendOutput);
            child.stderr.on("data", appendOutput);
            child.on("error", (error) => {
                resolve(
                    JSON.stringify({
                        success: false,
                        error: error.message,
                    })
                );
            });
            child.on("close", (code) => {
                resolve(
                    JSON.stringify({
                        success: code === 0,
                        scriptName,
                        scriptCommand: script,
                        exitCode: code,
                        output,
                    })
                );
            });
        });
    }
    ,
    {
        name: "runBuildProject",
        description: "Runs a build script defined in the project's package.json",
        schema:
            z.object({
                scriptName: z.string().describe("The name of the script to run from package.json"),
            })

    }

)
