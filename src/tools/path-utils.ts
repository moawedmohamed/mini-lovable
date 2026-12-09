import path from "node:path";

export function isOutsideWorkspace(
    workspacePath: string,
    targetPath: string
): boolean {
    const relativePath = path.relative(workspacePath, targetPath);

    return (
        relativePath === ".." ||
        relativePath.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativePath)
    );
}
