import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import type { CNL_ChannelType } from "../../channels/types.js";

type ComponentPayload = { "type": number };
type ComponentSerializer = { getJSON(): ComponentPayload; toJSON(): ComponentPayload };
type EnumCodes = Readonly<Record<string, number>>;
const enumFields = ["style", "size", "spacing", "channel_types"] as const;

export const ComponentChannelType = {
    guild_text: 0,
    dm: 1,
    guild_voice: 2,
    group_dm: 3,
    guild_category: 4,
    guild_announcement: 5,
    announcement_thread: 10,
    public_thread: 11,
    private_thread: 12,
    guild_stage_voice: 13,
    guild_directory: 14,
    guild_forum: 15,
    guild_media: 16,
} as const satisfies Record<string, CNL_ChannelType>;

export type ComponentEnumFields = Partial<Record<(typeof enumFields)[number], EnumCodes>>;
type EnumName<Codes extends EnumCodes, Value> = { [Name in keyof Codes]: Codes[Name] extends Value ? Name : never }[keyof Codes];
export type NamedComponentFields<Data, Enums extends ComponentEnumFields> = Data extends object ? {
    [Field in keyof Data]: Field extends keyof Enums
        ? Enums[Field] extends EnumCodes
            ? Field extends "channel_types" ? readonly (keyof Enums[Field])[] : EnumName<Enums[Field], Data[Field]>
            : Data[Field]
        : Data[Field];
} : never;

export type ComponentInput<Data extends ComponentPayload> = Data | { getJSON(): Data };
export type ComponentSlot<Data extends ComponentPayload> = [Data] extends [never] ? never : ComponentInput<Data>;
export type ComponentFields<Data> = Data extends ComponentPayload ? Omit<Data, "type"> : never;
export type ComponentField<Data, Field extends PropertyKey> = Data extends unknown ? Field extends keyof Data ? Data[Field] : never : never;
export type ComponentFieldName<Data> = Data extends unknown ? keyof Data : never;

type ComponentMethods<Builder extends ComponentSerializer> = Omit<Builder, keyof ComponentSerializer>;
export type ComponentView<Builder extends ComponentSerializer> = Pick<Builder, keyof ComponentSerializer> & {
    [Key in keyof ComponentMethods<Builder> as ComponentMethods<Builder>[Key] extends (...args: infer Args) => unknown ? Args extends [never, ...unknown[]] ? never : Key : never]:
        ComponentMethods<Builder>[Key] extends (...args: infer Args) => unknown ? (...args: Args) => ComponentView<Builder> : never;
};

export function resolveComponent<Data extends ComponentPayload>(component: ComponentInput<Data>): Data {
    return "getJSON" in component ? component.getJSON() : structuredClone(component);
}

function resolveEnumName(codes: EnumCodes, name: unknown, field: string): number {
    const value = typeof name === "string" && Object.hasOwn(codes, name) ? codes[name] : undefined;
    if (value === undefined) throw new AxiniteTypeError(`Invalid ${field}: ${String(name)}.`);
    return value;
}

export function encodeComponentFields(fields: object, enums: ComponentEnumFields = {}): Record<string, unknown> {
    const data: Record<string, unknown> = { ...structuredClone(fields) };

    for (const field of enumFields) {
        const value = data[field];
        if (value === undefined) continue;

        const codes = enums[field];
        if (!codes) throw new AxiniteTypeError(`This component does not support ${field}.`);
        if (field === "channel_types") {
            if (!Array.isArray(value)) throw new AxiniteTypeError("channel_types must be an array of channel type names.");
            data[field] = value.map(name => resolveEnumName(codes, name, field));
        } else {
            data[field] = resolveEnumName(codes, value, field);
        }
    }

    return data;
}

export function checkCount(count: number, minimum: number, maximum: number, field: string): void {
    if (count < minimum || count > maximum) throw new AxiniteTypeError(`${field} must have between ${minimum} and ${maximum} entries.`);
}

export function checkCustomId(customId: string | undefined): boolean {
    if (customId === undefined) return false;
    if (typeof customId !== "string" || customId.length === 0 || [...customId].length > 100) throw new AxiniteTypeError("Component custom IDs must be between 1 and 100 characters long.");
    return true;
}
