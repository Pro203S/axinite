import { existsSync } from 'fs';
import * as fs from 'fs/promises';

const FILE_NAME = ".axinite.json";

type Data = Partial<{
    "NOTICE": "This is an Axinite data file. DO NOT COMMIT OR MODIFY THIS FILE",
    [K: `command_${string}`]: Record<string, string>,
    [K: `${string}_commands`]: string,
    [K: `${string}_commands_${string}`]: Record<string, string>
}>;

async function ensure() {
    if (!existsSync(FILE_NAME))
        await fs.writeFile(FILE_NAME, JSON.stringify({
            "NOTICE": "This is an Axinite data file. DO NOT COMMIT OR MODIFY THIS FILE"
        }, null, 4), "utf-8");
}

async function read(): Promise<Data> {
    await ensure();
    return JSON.parse(await fs.readFile(FILE_NAME, "utf-8"));
}

async function write(data: Data): Promise<void> {
    await ensure();
    return await fs.writeFile(FILE_NAME, JSON.stringify(data, null, 2), "utf-8");
}

const data = {
    async getCommandGuildIds(applicationId: string): Promise<string[]> {
        const guildIds = new Set<string>();
        const prefix = `${applicationId}_commands_`;
        for (const [key, cache] of Object.entries(await read())) {
            const guildId = key.startsWith(prefix) ? key.slice(prefix.length) : /^command_(\d+)$/.exec(key)?.[1];
            if (guildId !== undefined && /^\d+$/.test(guildId) && typeof cache === "object" && typeof cache?.[applicationId] === "string") {
                guildIds.add(guildId);
            }
        }
        return [...guildIds];
    },
    async get<K extends keyof Data>(key: K): Promise<Data[K]> {
        return (await read())[key];
    },
    async set<K extends keyof Data>(key: K, value: Data[K]) {
        await ensure();
        const data = await read();
        await write({ ...data, [key]: value });
    },
    async remove<K extends keyof Data>(key: K) {
        await ensure();
        const data = await read();
        await write({ ...data, [key]: undefined });
    }
};

export default data;
