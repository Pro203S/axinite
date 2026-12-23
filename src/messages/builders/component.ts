import { GAT_MessageComponentTypeMap as DiscordComponentType } from "../../api/gateway.js";
import { MSG_ButtonStyle } from "../types.js";
import type {
    MSG_ActionRow, MSG_Button, MSG_Collapsible, MSG_Component, MSG_Container, MSG_File, MSG_MediaGallery, MSG_MenuActionItem,
    MSG_OverflowMenu, MSG_Section, MSG_Select, MSG_TextDisplay
} from "../types.js";
import {
    checkCount, checkCustomId, ComponentChannelType, encodeComponentFields, resolveComponent, type ComponentEnumFields, type ComponentField,
    type ComponentFieldName, type ComponentFields, type ComponentInput, type ComponentSlot, type ComponentView, type NamedComponentFields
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
type SelectName = { [Type in ComponentName]: ComponentPayload<Type> extends MSG_Select ? Type : never }[ComponentName];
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
type SelectFields = { [Type in SelectName]: BuilderFields<Type> & { "type": Type } }[SelectName];
type MediaGalleryItem = Omit<MSG_MediaGallery["items"][number], "media"> & { "url": string };
type CollapsibleItem = Omit<MSG_Collapsible["items"][number], "components"> & { "components": readonly ComponentInput<MSG_Collapsible["items"][number]["components"][number]>[] };
type OverflowMenuGroup = Omit<MSG_OverflowMenu["groups"][number], "components"> & { "components": readonly ComponentInput<MSG_MenuActionItem>[] };

class Component<Type extends ComponentName = ComponentName> {
    private _body: ComponentDraft = {};

    constructor(private readonly _type: Type) {
        if (typeof _type !== "string" || !Object.hasOwn(ComponentType, _type)) throw new TypeError(`Unknown component type ${String(_type)}.`);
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

    static actionRow(components: readonly ComponentInput<MSG_ActionRow["components"][number]>[], options: Pick<MSG_ActionRow, "id"> = {}): PublicComponent<"action_row"> {
        return Component.create("action_row", { ...options, "components": components.map(resolveComponent) });
    }

    static button(options: BuilderFields<"button">): PublicComponent<"button"> {
        return Component.create("button", options);
    }

    static select<Type extends SelectName>({ type, ...options }: SelectFields & { "type": Type }): PublicComponent<Type> {
        return Component.create(type, options);
    }

    static section(components: readonly ComponentInput<MSG_Section["components"][number]>[], accessory: ComponentInput<MSG_Section["accessory"]>, options: Pick<MSG_Section, "id"> = {}): PublicComponent<"section"> {
        return Component.create("section", { ...options, "components": components.map(resolveComponent), "accessory": resolveComponent(accessory) });
    }

    static thumbnail(url: string, options: Omit<BuilderFields<"thumbnail">, "media"> = {}): PublicComponent<"thumbnail"> {
        return Component.create("thumbnail", { ...options, "media": { url } });
    }

    static mediaGallery(items: readonly MediaGalleryItem[], options: Pick<MSG_MediaGallery, "id"> = {}): PublicComponent<"media_gallery"> {
        return Component.create("media_gallery", { ...options, "items": items.map(({ url, ...item }) => ({ ...item, "media": { url } })) });
    }

    static file(url: `attachment://${string}`, options: Pick<MSG_File, "id" | "spoiler"> = {}): PublicComponent<"file"> {
        return Component.create("file", { ...options, "file": { url } });
    }

    static separator(options: BuilderFields<"separator"> = {}): PublicComponent<"separator"> {
        return Component.create("separator", options);
    }

    static container(components: readonly ComponentInput<MSG_Container["components"][number]>[], options: Omit<MSG_Container, "type" | "components"> = {}): PublicComponent<"container"> {
        return Component.create("container", { ...options, "components": components.map(resolveComponent) });
    }

    static collapsible(items: readonly CollapsibleItem[], options: Pick<MSG_Collapsible, "id"> = {}): PublicComponent<"collapsible"> {
        return Component.create("collapsible", { ...options, "items": items.map(({ components, ...item }) => ({ ...item, "components": components.map(resolveComponent) })) });
    }

    static overflowMenu(groups: readonly OverflowMenuGroup[], options: Pick<MSG_OverflowMenu, "id"> = {}): PublicComponent<"overflow_menu"> {
        return Component.create("overflow_menu", { ...options, "groups": groups.map(({ components, ...group }) => ({ ...group, "components": components.map(resolveComponent) })) });
    }

    static menuActionItem(options: BuilderFields<"menu_action_item">): PublicComponent<"menu_action_item"> {
        return Component.create("menu_action_item", options);
    }

    getJSON(): ComponentPayload<Type> {
        this.validate();
        return structuredClone({ ...this._body, "type": ComponentType[this._type] }) as ComponentPayload<Type>;
    }

    toJSON(): ComponentPayload<Type> {
        return this.getJSON();
    }

    private static create<Type extends ComponentName>(type: Type, fields: object): PublicComponent<Type> {
        const component = new Component(type).applyFields(fields);
        component.validate();
        return component as Component<Type> & PublicComponent<Type>;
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
                    throw new TypeError("A select menu must be the only component in its Action Row.");
                }
                break;
            case ComponentType.button:
                if (style === undefined) throw new TypeError("Buttons require a style.");
                if (style === MSG_ButtonStyle.link) {
                    if (!url || hasCustomId || this._body.sku_id !== undefined) throw new TypeError("Link buttons require a URL and forbid custom IDs and SKU IDs.");
                } else if (style === MSG_ButtonStyle.premium) {
                    if (!this._body.sku_id || hasCustomId || url !== undefined || label !== undefined || this._body.emoji !== undefined) throw new TypeError("Premium buttons require a SKU ID and forbid custom IDs, URLs, labels and emojis.");
                } else if (!hasCustomId || url !== undefined || this._body.sku_id !== undefined) {
                    throw new TypeError("This button style requires a custom ID and forbids URLs and SKU IDs.");
                }
                break;
            case ComponentType.string_select:
                checkCount(options?.length ?? 0, 1, 25, "String Select options");
                if (!hasCustomId) throw new TypeError("Select menus require a custom ID.");
                break;
            case ComponentType.user_select:
            case ComponentType.role_select:
            case ComponentType.mentionable_select:
            case ComponentType.channel_select:
                if (!hasCustomId) throw new TypeError("Select menus require a custom ID.");
                break;
            case ComponentType.section:
                checkCount(components?.length ?? 0, 1, 3, "Section components");
                if (!this._body.accessory) throw new TypeError("Sections require an accessory.");
                break;
            case ComponentType.thumbnail:
                if (!this._body.media?.url) throw new TypeError("Thumbnails require a media URL.");
                break;
            case ComponentType.media_gallery:
                checkCount(items?.length ?? 0, 1, 10, "Media Gallery items");
                break;
            case ComponentType.file: {
                const fileUrl = this._body.file?.url;
                if (!fileUrl?.startsWith("attachment://") || fileUrl.length === "attachment://".length) throw new TypeError("File components require an attachment:// URL with a filename.");
                break;
            }
            case ComponentType.container:
                if (!components) throw new TypeError("Containers require a components array.");
                break;
            case ComponentType.collapsible:
                checkCount(items?.length ?? 0, 1, 10, "Collapsible items");
                if (items?.some(item => !("components" in item) || item.components.length === 0)) throw new RangeError("Collapsible items require at least one component.");
                break;
            case ComponentType.overflow_menu:
                checkCount(groups?.length ?? 0, 1, 8, "Overflow Menu groups");
                checkCount(groups?.reduce((count, group) => count + group.components.length, 0) ?? 0, 1, 8, "Overflow Menu items");
                if (groups?.some(group => group.components.length === 0)) throw new RangeError("Overflow Menu groups require at least one action item.");
                break;
            case ComponentType.menu_action_item:
                if (label === undefined) throw new TypeError("Menu action items require a label.");
                if (style === MenuActionItemStyle.link ? !url || hasCustomId : !hasCustomId || url !== undefined) throw new TypeError("Link menu action items require a URL and other menu action items require a custom ID.");
                break;
        }
    }
}

type PublicComponent<Type extends ComponentName = ComponentName> = Type extends unknown ? ComponentView<Component<Type>> : never;

const PublicComponent = Component as Pick<typeof Component, keyof typeof Component> & {
    new <Type extends ComponentName>(type: Type): PublicComponent<Type>;
};

export default PublicComponent;
