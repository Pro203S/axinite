import { hash } from "../lib/hash";
import type { CMD_CommandCreators } from "./types.js";

export default function MapCommands(commands: CMD_CommandCreators[]) {
    const obj: Record<string, string> = {};
    for (const cmd of commands) {
        const json = cmd.getJSON();
        obj[json.name] = hash(json);
    }

    return hash(obj);
}
