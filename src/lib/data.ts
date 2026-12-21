import { existsSync } from 'fs';
import * as fs from 'fs/promises';

const FILE_NAME = ".axinite.json";

type Data = Partial<{
    "NOTICE": "This is an Axinite data file. DO NOT COMMIT OR MODIFY THIS FILE",
    "commands": string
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