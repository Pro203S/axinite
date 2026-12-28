import AxiniteTypeError from "../../errors/AxiniteTypeError.js";
import { GAT_MessageComponentTypeMap as DiscordComponentType } from "../../gateway/types.js";
import { IncludesKeys } from "../../lib/typeCheck.js";
import type { MSG_ModalComponent, MSG_Select } from "../types.js";
import {
    checkCount, checkCustomId, ComponentChannelType, encodeComponentFields, resolveComponent, type ComponentEnumFields, type ComponentField,
    type ComponentFieldName, type ComponentFields, type ComponentInput, type ComponentSlot, type ComponentView, type NamedComponentFields
} from "./componentFields.js";

const ComponentType = {
    text_display: DiscordComponentType.text_display,
    label: DiscordComponentType.label,
    text_input: DiscordComponentType.text_input,
    string_select: DiscordComponentType.string_select,
    user_select: DiscordComponentType.user_select,
    role_select: DiscordComponentType.role_select,
    mentionable_select: DiscordComponentType.mentionable_select,
    channel_select: DiscordComponentType.channel_select,
    file_upload: DiscordComponentType.file_upload,
    radio_group: DiscordComponentType.radio_group,
    checkbox_group: DiscordComponentType.checkbox_group,
    checkbox: DiscordComponentType.checkbox,
    color_picker: DiscordComponentType.color_picker,
} as const;

const TextInputStyle = { short: 1, paragraph: 2 } as const;
const ComponentEnums = {
    text_input: { style: TextInputStyle },
    channel_select: { channel_types: ComponentChannelType },
} as const;

type ModalLabel = Extract<MSG_ModalComponent, { "type": typeof ComponentType.label }>;
type ModalInput = ModalLabel["component"];
type ModalData = MSG_ModalComponent | ModalInput;
type ModalName = keyof typeof ComponentType;
type ModalPayload<Type extends ModalName> = Type extends ModalName ? Extract<ModalData, { "type": (typeof ComponentType)[Type] }> : never;
type ModalField<Type extends ModalName, Field extends PropertyKey> = ComponentField<ModalPayload<Type>, Field>;
type ModalBuilderFields = {
    [Type in ModalName]: NamedComponentFields<ComponentFields<ModalPayload<Type>>, Type extends keyof typeof ComponentEnums ? (typeof ComponentEnums)[Type] : {}>;
};
type BuilderFields<Type extends ModalName> = ModalBuilderFields[Type];
type ModalDraft = { [Field in Exclude<ComponentFieldName<ModalData>, "type">]?: ComponentField<ModalData, Field> };

const ModalRequiredKeys = {
    text_display: ["content"],
    label: ["label", "component"],
    text_input: ["custom_id", "style"],
    string_select: ["custom_id", "options"],
    user_select: ["custom_id"],
    role_select: ["custom_id"],
    mentionable_select: ["custom_id"],
    channel_select: ["custom_id"],
    file_upload: ["custom_id"],
    radio_group: ["custom_id", "options"],
    checkbox_group: ["custom_id", "options"],
    checkbox: ["custom_id"],
    color_picker: ["custom_id"]
} satisfies Record<ModalName, (keyof ModalDraft)[]>;

const modalInputTypes = Object.values(ComponentType).filter(type => type !== ComponentType.text_display && type !== ComponentType.label);

function isModalInput(component: ModalInput | MSG_Select): component is ModalInput {
    return modalInputTypes.includes(component.type) && (!("disabled" in component) || component.disabled === undefined);
}

function resolveModalInput(input: ComponentInput<ModalInput | MSG_Select>): ModalInput {
    const component = resolveComponent(input);
    if (!isModalInput(component)) throw new AxiniteTypeError("Labels require a modal input. Modal select menus do not support the disabled field.");
    return component;
}

class ModalComponent<Type extends ModalName = ModalName> {
    private _body: ModalDraft = {};

    constructor(private readonly _type: Type) {
        if (typeof _type !== "string" || !Object.hasOwn(ComponentType, _type)) throw new AxiniteTypeError(`Unknown modal component type ${String(_type)}.`);
    }

    set(fields: Partial<BuilderFields<Type>>): this {
        return this.applyFields(fields);
    }

    id(id: number): this {
        this._body.id = id;
        return this;
    }

    customId(customId: ModalField<Type, "custom_id">): this {
        this._body.custom_id = customId;
        return this;
    }

    style(style: NonNullable<ComponentField<BuilderFields<Type>, "style">>): this {
        return this.applyFields({ style });
    }

    label(label: ModalField<Type, "label">): this {
        this._body.label = label;
        return this;
    }

    description(description: ModalField<Type, "description">): this {
        this._body.description = description;
        return this;
    }

    content(content: ModalField<Type, "content">): this {
        this._body.content = content;
        return this;
    }

    placeholder(placeholder: ModalField<Type, "placeholder">): this {
        this._body.placeholder = placeholder;
        return this;
    }

    required(required: ModalField<Type, "required">): this {
        this._body.required = required;
        return this;
    }

    component(input: ComponentSlot<ModalPayload<Type> extends ModalLabel ? ModalInput | MSG_Select : never>): this {
        this._body.component = resolveModalInput(input);
        return this;
    }

    addOption(option: NonNullable<ModalField<Type, "options">>[number]): this {
        this._body.options = [...(this._body.options ?? []), structuredClone(option)];
        return this;
    }

    getJSON(): ModalPayload<Type> {
        const keys = ModalRequiredKeys[this._type] satisfies (keyof typeof this._body)[];
        if (!IncludesKeys(this._body, keys)) throw new AxiniteTypeError(`Missing required properties for ${this.constructor.name}.`, {
            "need": keys
        });

        this.validate();
        return structuredClone({ ...this._body, "type": ComponentType[this._type] }) as ModalPayload<Type>;
    }

    toJSON(): ModalPayload<Type> {
        return this.getJSON();
    }

    private applyFields(fields: object): this {
        const enums: Partial<Record<ModalName, ComponentEnumFields>> = ComponentEnums;
        this._body = { ...this._body, ...encodeComponentFields(fields, enums[this._type]) };
        return this;
    }

    private validate(): void {
        const { custom_id, style, label, component, options, content, disabled, file_types } = this._body;
        if (this._type === "text_display") {
            if (content === undefined) throw new AxiniteTypeError("Text displays require content.");
            return;
        }
        if (this._type === "label") {
            if (label === undefined || !component || !isModalInput(component)) throw new AxiniteTypeError("Labels require text and a supported modal input.");
            return;
        }

        if (!checkCustomId(custom_id)) throw new AxiniteTypeError("Modal inputs require a custom ID.");
        if (disabled !== undefined) throw new AxiniteTypeError("Modal select menus do not support the disabled field.");

        switch (this._type) {
            case "text_input":
                if (style !== TextInputStyle.short && style !== TextInputStyle.paragraph) throw new AxiniteTypeError("Text inputs require a style.");
                break;
            case "string_select":
                checkCount(options?.length ?? 0, 1, 25, "String Select options");
                break;
            case "file_upload":
                checkCount(file_types?.length ?? 0, 0, 10, "File Upload file types");
                break;
            case "radio_group":
                checkCount(options?.length ?? 0, 2, 10, "Radio Group options");
                break;
            case "checkbox_group":
                checkCount(options?.length ?? 0, 1, 10, "Checkbox Group options");
                break;
        }
    }
}

type PublicModalComponent<Type extends ModalName = ModalName> = Type extends unknown ? ComponentView<ModalComponent<Type>> : never;

const PublicModalComponent = ModalComponent as Pick<typeof ModalComponent, keyof typeof ModalComponent> & {
    new <Type extends ModalName>(type: Type): PublicModalComponent<Type>;
};

export default PublicModalComponent;
