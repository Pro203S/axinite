import { existsSync } from "node:fs";
import { isBunRuntime } from "./bun";
import * as fs from 'node:fs/promises';

const file = {
    exists(path: string) {
        return existsSync(path);
    },
    async write(path: string, content: string | Buffer) {
        if (!isBunRuntime) {
            await fs.writeFile(path, content);
            return;
        }

        return await Bun.write(path, content);
    },
    async readAsBuffer(path: string): Promise<Buffer> {
        if (!isBunRuntime) {
            return await fs.readFile(path);
        }

        return Buffer.from(await Bun.file(path).arrayBuffer());
    },
    async readAsJSON<T extends any>(path: string): Promise<T> {
        if (!isBunRuntime) {
            return JSON.parse(await fs.readFile(path, "utf-8"));
        }

        return await Bun.file(path).json();
    },
    async readAsText(path: string): Promise<string> {
        if (!isBunRuntime) {
            return await fs.readFile(path, "utf-8");
        }

        return await Bun.file(path).text();
    },
    async remove(path: string) {
        return await fs.rm(path, { "recursive": true, "force": true });
    }
};

export default file;