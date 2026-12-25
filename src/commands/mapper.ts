import { hash } from "../lib/hash.js";
import type { CMD_ApplicationCommandType, CMD_CreateGlobalApplicationCommandBody } from "./types.js";

export function getCommandKey(name: string, type: CMD_ApplicationCommandType = 1): string {
    return `${type}:${name}`;
}

export default function MapCommands(commands: CMD_CreateGlobalApplicationCommandBody[]) {
    const obj: Record<string, string> = {};
    for (const command of commands) {
        obj[getCommandKey(command.name, command.type)] = hash(command);
    }

    return hash(obj);
}
