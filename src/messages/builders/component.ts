import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { GAT_MessageComponentTypeMap as DiscordComponentType } from "../../gateway/types.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import { MSG_ButtonStyle } from "../types.js";
import type {
    MSG_ActionRow, MSG_Button, MSG_Component, MSG_Container, MSG_MenuActionItem, MSG_Section, MSG_TextDisplay
} from "../types.js";
import {
    checkCount, checkCustomId, ComponentChannelType, encodeComponentFields, resolveComponent, type ComponentEnumFields, type ComponentField,
    type ComponentFieldName, type ComponentFields, type ComponentSlot, type ComponentView, type NamedComponentFields
} from "./componentFields.js";

const ComponentType = {
    action_row: DiscordComponentType.action_row,
    button: DiscordComponentType.button,
    string_select: DiscordComponentType.string_select,
    user_select: DiscordComponentType.user_select,
    role_select: DiscordComponentType.role_select,
    mentionable_select: DiscordComponentType.mentionable_select,
    channel_select: DiscordComponentType.channel_select,
    section: DiscordComponentType.section,
    thumbnail: DiscordComponentType.thumbnail,
    media_gallery: DiscordComponentType.media_gallery,
    file: DiscordComponentType.file,
    separator: DiscordComponentType.separator,
    container: DiscordComponentType.container,
    collapsible: DiscordComponentType.collapsible,
    overflow_menu: DiscordComponentType.overflow_menu,
    menu_action_item: DiscordComponentType.menu_action_item,
} as const;

const MenuActionItemStyle = { default: 1, danger: 2, link: 3 } as const;
const ComponentEnums = {
    button: { style: MSG_ButtonStyle },
    menu_action_item: { style: MenuActionItemStyle },
    thumbnail: { size: { large_responsive: 0, large: 1, medium_responsive: 2, medium: 3, small: 4 } },
    separator: { spacing: { small: 1, large: 2 } },
    channel_select: { channel_types: ComponentChannelType },
} as const;

type ComponentData = Exclude<MSG_Component, MSG_TextDisplay> | MSG_ActionRow["components"][number] | MSG_Section["accessory"] | MSG_MenuActionItem;
type ComponentName = keyof typeof ComponentType;
type ComponentPayload<Type extends ComponentName> = Type extends ComponentName ? Extract<ComponentData, { "type": (typeof ComponentType)[Type] }> : never;
type ComponentDraft = {
    [Field in Exclude<ComponentFieldName<ComponentData>, "type" | "components">]?: ComponentField<ComponentData, Field>;
} & { "components"?: (MSG_Container["components"][number] | MSG_ActionRow["components"][number])[] };
type ComponentChild<Type extends ComponentName> = NonNullable<ComponentField<ComponentPayload<Type>, "components">>[number];
type ButtonData = Exclude<MSG_Button, { "style": 6 }> | (Extract<MSG_Button, { "style": 6 }> & { "label"?: never; "emoji"?: never });
type MenuActionItemFields = Omit<MSG_MenuActionItem, "type" | "style" | "custom_id" | "url"> & (
    { "style"?: "default" | "danger"; "custom_id": string; "url"?: never } | { "style": "link"; "url": string; "custom_id"?: never }
);
type ComponentBuilderFields = {
    [Type in ComponentName]: Type extends "menu_action_item" ? MenuActionItemFields : NamedComponentFields<
        ComponentFields<Type extends "button" ? ButtonData : ComponentPayload<Type>>,
        Type extends keyof typeof ComponentEnums ? (typeof ComponentEnums)[Type] : {}
    >;
};
type BuilderFields<Type extends ComponentName> = ComponentBuilderFields[Type];

const ComponentRequiredKeys = {
    action_row: ["components"],
    button: ["style"],
    string_select: ["custom_id", "options"],
    user_select: ["custom_id"],
    role_select: ["custom_id"],
    mentionable_select: ["custom_id"],
    channel_select: ["custom_id"],
    section: ["components", "accessory"],
    thumbnail: ["media"],
    media_gallery: ["items"],
    file: ["file"],
    separator: [],
    container: ["components"],
    collapsible: ["items"],
    overflow_menu: ["groups"],
    menu_action_item: ["label"]
} satisfies Record<ComponentName, (keyof ComponentDraft)[]>;

class Component<Type extends ComponentName = ComponentName> {
    private _body: ComponentDraft = {};

    constructor(private readonly _type: Type) {
        if (typeof _type !== "string" || !Object.hasOwn(ComponentType, _type)) throw new AxiniteTypeError(`Unknown component type ${String(_type)}.`);
        if (_type === "container") this._body.components = [];
    }

    set(fields: Partial<BuilderFields<Type>>): this {
        return this.applyFields(fields);
    }

    id(id: number): this {
        this._body.id = id;
        return this;
    }

    customId(customId: ComponentField<ComponentPayload<Type>, "custom_id">): this {
        this._body.custom_id = customId;
        return this;
    }

    style(style: NonNullable<ComponentField<BuilderFields<Type>, "style">>): this {
        return this.applyFields({ style });
    }

    label(label: ComponentField<ComponentPayload<Type>, "label">): this {
        this._body.label = label;
        return this;
    }

    description(description: ComponentField<ComponentPayload<Type>, "description">): this {
        this._body.description = description;
        return this;
    }

    url(url: ComponentField<ComponentPayload<Type>, "url">): this {
        this._body.url = url;
        return this;
    }

    skuId(skuId: ComponentField<ComponentPayload<Type>, "sku_id">): this {
        this._body.sku_id = skuId;
        return this;
    }

    placeholder(placeholder: ComponentField<ComponentPayload<Type>, "placeholder">): this {
        this._body.placeholder = placeholder;
        return this;
    }

    required(required: ComponentField<ComponentPayload<Type>, "required">): this {
        this._body.required = required;
        return this;
    }

    addComponent(component: ComponentSlot<ComponentChild<Type>>): this {
        const child = resolveComponent(component);
        this._body.components = [...(this._body.components ?? []), child];
        return this;
    }

    accessory(accessory: ComponentSlot<NonNullable<ComponentField<ComponentPayload<Type>, "accessory">>>): this {
        this._body.accessory = resolveComponent(accessory);
        return this;
    }

    addOption(option: NonNullable<ComponentField<ComponentPayload<Type>, "options">>[number]): this {
        this._body.options = [...(this._body.options ?? []), structuredClone(option)];
        return this;
    }

    getJSON(): ComponentPayload<Type> {
        const keys: (keyof typeof this._body)[] = [...ComponentRequiredKeys[this._type]];
        const { style } = this._body;
        if (this._type === "button" && style !== undefined) {
            if (style === MSG_ButtonStyle.link) keys.push("url");
            else if (style === MSG_ButtonStyle.premium) keys.push("sku_id");
            else keys.push("custom_id");
        }
        if (this._type === "menu_action_item") keys.push(style === MenuActionItemStyle.link ? "url" : "custom_id");
        if (!IncludesKeys(this._body, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        this.validate();
        return structuredClone({ ...this._body, "type": ComponentType[this._type] }) as ComponentPayload<Type>;
    }

    toJSON(): ComponentPayload<Type> {
        return this.getJSON();
    }

    private applyFields(fields: object): this {
        const enums: Partial<Record<ComponentName, ComponentEnumFields>> = ComponentEnums;
        this._body = { ...this._body, ...encodeComponentFields(fields, enums[this._type]) };
        return this;
    }

    private validate(): void {
        const { custom_id, style, url, label, components, options, items, groups } = this._body;
        const hasCustomId = checkCustomId(custom_id);

        switch (ComponentType[this._type]) {
            case ComponentType.action_row:
                checkCount(components?.length ?? 0, 1, 5, "Action Row components");
                if (components && components.length > 1 && components.some(child => child.type !== ComponentType.button && child.type !== ComponentType.overflow_menu)) {
                    throw new AxiniteTypeError("A select menu must be the only component in its Action Row.");
                }
                break;
            case ComponentType.button:
                if (style === undefined) throw new AxiniteTypeError("Buttons require a style.");
                if (style === MSG_ButtonStyle.link) {
                    if (!url || hasCustomId || this._body.sku_id !== undefined) throw new AxiniteTypeError("Link buttons require a URL and forbid custom IDs and SKU IDs.");
                } else if (style === MSG_ButtonStyle.premium) {
                    if (!this._body.sku_id || hasCustomId || url !== undefined || label !== undefined || this._body.emoji !== undefined) throw new AxiniteTypeError("Premium buttons require a SKU ID and forbid custom IDs, URLs, labels and emojis.");
                } else if (!hasCustomId || url !== undefined || this._body.sku_id !== undefined) {
                    throw new AxiniteTypeError("This button style requires a custom ID and forbids URLs and SKU IDs.");
                }
                break;
            case ComponentType.string_select:
                checkCount(options?.length ?? 0, 1, 25, "String Select options");
                if (!hasCustomId) throw new AxiniteTypeError("Select menus require a custom ID.");
                break;
            case ComponentType.user_select:
            case ComponentType.role_select:
            case ComponentType.mentionable_select:
            case ComponentType.channel_select:
                if (!hasCustomId) throw new AxiniteTypeError("Select menus require a custom ID.");
                break;
            case ComponentType.section:
                checkCount(components?.length ?? 0, 1, 3, "Section components");
                if (!this._body.accessory) throw new AxiniteTypeError("Sections require an accessory.");
                break;
            case ComponentType.thumbnail:
                if (!this._body.media?.url) throw new AxiniteTypeError("Thumbnails require a media URL.");
                break;
            case ComponentType.media_gallery:
                checkCount(items?.length ?? 0, 1, 10, "Media Gallery items");
                break;
            case ComponentType.file: {
                const fileUrl = this._body.file?.url;
                if (!fileUrl?.startsWith("attachment://") || fileUrl.length === "attachment://".length) throw new AxiniteTypeError("File components require an attachment:// URL with a filename.");
                break;
            }
            case ComponentType.container:
                if (!components) throw new AxiniteTypeError("Containers require a components array.");
                break;
            case ComponentType.collapsible:
                checkCount(items?.length ?? 0, 1, 10, "Collapsible items");
                if (items?.some(item => !("components" in item) || item.components.length === 0)) throw new AxiniteTypeError("Collapsible items require at least one component.");
                break;
            case ComponentType.overflow_menu:
                checkCount(groups?.length ?? 0, 1, 8, "Overflow Menu groups");
                checkCount(groups?.reduce((count, group) => count + group.components.length, 0) ?? 0, 1, 8, "Overflow Menu items");
                if (groups?.some(group => group.components.length === 0)) throw new AxiniteTypeError("Overflow Menu groups require at least one action item.");
                break;
            case ComponentType.menu_action_item:
                if (label === undefined) throw new AxiniteTypeError("Menu action items require a label.");
                if (style === MenuActionItemStyle.link ? !url || hasCustomId : !hasCustomId || url !== undefined) throw new AxiniteTypeError("Link menu action items require a URL and other menu action items require a custom ID.");
                break;
        }
    }
}

type PublicComponent<Type extends ComponentName = ComponentName> = Type extends unknown ? ComponentView<Component<Type>> : never;

const PublicComponent = Component as Pick<typeof Component, keyof typeof Component> & {
    new <Type extends ComponentName>(type: Type): PublicComponent<Type>;
};

export default PublicComponent;
