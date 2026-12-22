import { hash } from "../lib/hash";
import type { CMD_ApplicationCommandType, CMD_CommandCreators } from "./types.js";

export function getCommandKey(name: string, type: CMD_ApplicationCommandType = 1): string {
    return `${type}:${name}`;
}

export default function MapCommands(commands: CMD_CommandCreators[]) {
    const obj: Record<string, string> = {};
    for (const cmd of commands) {
        const json = cmd.getJSON();
        obj[getCommandKey(json.name, json.type)] = hash(json);
    }

    return hash(obj);
}
