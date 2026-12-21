import { hash } from "../lib/hash";
import ChatInputCommand from "./chatInput";

export default function MapCommands(commands: ChatInputCommand[]) {
    const obj: Record<string, string> = {};
    for (const cmd of commands) {
        const json = cmd.getJSON();
        obj[json.name] = hash(json);
    }

    return hash(obj);
}