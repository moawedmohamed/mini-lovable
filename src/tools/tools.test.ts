import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getProjectInfo } from "./GetProjectInfo.js";
import { listProjectFiles } from "./listProjectfiles.js";
import { readFileFromProject } from "./readProjectFiles.js";
import { createProjectFile } from "./createProjectFile.js";
import { updateProjectFile } from "./updateProjectFile.js";
import { runBuildProject } from "./runBuildProject.js";
import { isOutsideWorkspace } from "./path-utils.js";

let workspace: string;
let outsideDir: string;

beforeEach(async () => {
    workspace = await mkdtemp(path.join(tmpdir(), "mini-lovable-ws-"));
    outsideDir = await mkdtemp(path.join(tmpdir(), "mini-lovable-out-"));
});

afterEach(async () => {
    await rm(workspace, { recursive: true, force: true });
    await rm(outsideDir, { recursive: true, force: true });
});

describe("isOutsideWorkspace", () => {
    it("returns false for paths inside the workspace", () => {
        expect(isOutsideWorkspace(workspace, path.join(workspace, "a.txt"))).toBe(false);
    });

    it("returns true for paths outside the workspace", () => {
        expect(isOutsideWorkspace(workspace, path.join(outsideDir, "a.txt"))).toBe(true);
    });
});

describe("createProjectFile", () => {
    it("creates a new file in the workspace", async () => {
        const create = createProjectFile(workspace);
        await create.invoke({ filePath: "hello.txt", content: "hello" });

        expect(await readFile(path.join(workspace, "hello.txt"), "utf-8")).toBe("hello");
    });

    it("creates a file inside an existing subdirectory", async () => {
        await mkdir(path.join(workspace, "src"));
        const create = createProjectFile(workspace);
        await create.invoke({ filePath: "src/app.ts", content: "export {};" });

        expect(await readFile(path.join(workspace, "src", "app.ts"), "utf-8")).toBe("export {};");
    });

    it("creates missing parent directories", async () => {
        const create = createProjectFile(workspace);
        await create.invoke({ filePath: "src/components/Button.tsx", content: "button" });

        expect(
            await readFile(path.join(workspace, "src", "components", "Button.tsx"), "utf-8"),
        ).toBe("button");
    });

    it("rejects creating files through a symlink that escapes the workspace", async () => {
        await symlink(outsideDir, path.join(workspace, "link"));
        const create = createProjectFile(workspace);

        await expect(create.invoke({ filePath: "link/new.txt", content: "x" })).rejects.toThrow(
            "Parent directory is outside the workspace",
        );
    });

    it("rejects absolute paths", async () => {
        const create = createProjectFile(workspace);
        await expect(create.invoke({ filePath: "/tmp/evil.txt", content: "x" })).rejects.toThrow(
            "File path must be relative",
        );
    });

    it("rejects paths outside the workspace", async () => {
        const create = createProjectFile(workspace);
        await expect(create.invoke({ filePath: "../escape.txt", content: "x" })).rejects.toThrow(
            "File path is outside the workspace",
        );
    });

    it("does not overwrite an existing file", async () => {
        const create = createProjectFile(workspace);
        await create.invoke({ filePath: "hello.txt", content: "first" });

        await expect(create.invoke({ filePath: "hello.txt", content: "second" })).rejects.toThrow(
            /EEXIST/,
        );
        expect(await readFile(path.join(workspace, "hello.txt"), "utf-8")).toBe("first");
    });
});

describe("updateProjectFile", () => {
    it("updates an existing file", async () => {
        await writeFile(path.join(workspace, "app.txt"), "old");
        const update = updateProjectFile(workspace);
        await update.invoke({ filePath: "app.txt", content: "new" });

        expect(await readFile(path.join(workspace, "app.txt"), "utf-8")).toBe("new");
    });

    it("throws for a missing file", async () => {
        const update = updateProjectFile(workspace);
        await expect(update.invoke({ filePath: "missing.txt", content: "x" })).rejects.toThrow(
            "File does not exist",
        );
    });

    it("rejects absolute paths", async () => {
        const update = updateProjectFile(workspace);
        await expect(update.invoke({ filePath: "/tmp/evil.txt", content: "x" })).rejects.toThrow(
            "File path must be relative",
        );
    });

    it("rejects paths outside the workspace", async () => {
        const outsideFile = path.join(outsideDir, "outside.txt");
        await writeFile(outsideFile, "outside");

        const update = updateProjectFile(workspace);
        const relative = path.relative(workspace, outsideFile);
        await expect(update.invoke({ filePath: relative, content: "x" })).rejects.toThrow(
            "File path is outside the workspace",
        );
    });
});

describe("readFileFromProject", () => {
    it("reads a file from the workspace", async () => {
        await writeFile(path.join(workspace, "notes.md"), "# Notes");
        const read = readFileFromProject(workspace);
        const result = JSON.parse((await read.invoke({ filePath: "notes.md" })) as string);

        expect(result.filePath).toBe("notes.md");
        expect(result.content).toBe("# Notes");
    });

    it("rejects paths outside the workspace", async () => {
        const outsideFile = path.join(outsideDir, "secret.txt");
        await writeFile(outsideFile, "secret");
        const read = readFileFromProject(workspace);

        await expect(read.invoke({ filePath: path.relative(workspace, outsideFile) })).rejects.toThrow(
            "File path is outside the workspace",
        );
    });
});

describe("listProjectFiles", () => {
    beforeEach(async () => {
        await writeFile(path.join(workspace, "a.txt"), "a");
        await mkdir(path.join(workspace, "src"));
        await writeFile(path.join(workspace, "src", "b.ts"), "b");
        await mkdir(path.join(workspace, "src", "deep"));
        await writeFile(path.join(workspace, "src", "deep", "c.ts"), "c");
        await mkdir(path.join(workspace, "node_modules"));
        await writeFile(path.join(workspace, "node_modules", "dep.js"), "dep");
        await mkdir(path.join(workspace, ".git"));
        await writeFile(path.join(workspace, ".git", "config"), "cfg");
        await mkdir(path.join(workspace, "dist"));
        await writeFile(path.join(workspace, "dist", "out.js"), "out");
    });

    it("lists files recursively and skips ignored directories", async () => {
        const result = JSON.parse(
            (await listProjectFiles(workspace).invoke({})) as string,
        );

        expect(result.files).toEqual(["a.txt", "src/b.ts", "src/deep/c.ts"]);
        expect(result.count).toBe(3);
    });

    it("only lists the top level when recursive is false", async () => {
        const result = JSON.parse(
            (await listProjectFiles(workspace).invoke({ recursive: false })) as string,
        );

        expect(result.files).toEqual(["a.txt"]);
    });

    it("respects maxDepth", async () => {
        const result = JSON.parse(
            (await listProjectFiles(workspace).invoke({ maxDepth: 1 })) as string,
        );

        expect(result.files).toEqual(["a.txt", "src/b.ts"]);
    });
});

describe("getProjectInfo", () => {
    it("reads name and dependencies from package.json", async () => {
        await writeFile(
            path.join(workspace, "package.json"),
            JSON.stringify({
                name: "demo",
                dependencies: { react: "^18.0.0" },
                devDependencies: { vitest: "^1.0.0" },
            }),
        );

        const result = JSON.parse(
            (await getProjectInfo(workspace).invoke({})) as string,
        );

        expect(result.name).toBe("demo");
        expect(result.dependencies).toEqual({ react: "^18.0.0" });
        expect(result.devDependencies).toEqual({ vitest: "^1.0.0" });
    });
});

describe("runBuildProject", () => {
    it("returns an error when the script does not exist", async () => {
        await writeFile(
            path.join(workspace, "package.json"),
            JSON.stringify({ name: "demo", scripts: {} }),
        );

        const run = runBuildProject(workspace);
        const result = JSON.parse((await run.invoke({ scriptName: "missing" })) as string);

        expect(result.success).toBe(false);
        expect(result.availableScripts).toEqual([]);
    });

    it("runs an existing script successfully", async () => {
        await writeFile(
            path.join(workspace, "package.json"),
            JSON.stringify({
                name: "demo",
                scripts: { ok: 'node -e "process.exit(0)"' },
            }),
        );

        const run = runBuildProject(workspace);
        const result = JSON.parse((await run.invoke({ scriptName: "ok" })) as string);

        expect(result.success).toBe(true);
        expect(result.exitCode).toBe(0);
    }, 20_000);
});
