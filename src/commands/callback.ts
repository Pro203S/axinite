import { GAT_InteractionResponseTypeMap, type GAT_InteractionCallbackResponse, type GAT_InteractionResponseData, type GAT_MessageInteractionResponseData, type GAT_ModalInteractionResponseData } from "../gateway/types.js";
import { getRest } from "../api/REST.js";
import type REST from "../api/REST.js";
import AxiniteRESTError from "../errors/AxiniteRESTError.js";
import AxiniteTypeError from "../errors/AxiniteTypeError.js";
import { resolveComponent, type ComponentInput } from "../messages/builders/componentFields.js";
import type Embed from "../messages/builders/embed.js";
import type { MSG_CreateMessageBody, MSG_Message } from "../messages/types.js";
import type { CMD_ApplicationCommandOptionChoice } from "./types.js";

const EDITABLE_MESSAGE_FLAGS = (1 << 2) | (1 << 15); // SUPPRESS_EMBEDS and IS_COMPONENTS_V2

type ResponseType = keyof typeof GAT_InteractionResponseTypeMap;
type ResponseData<Type extends ResponseType> = GAT_InteractionResponseData<(typeof GAT_InteractionResponseTypeMap)[Type]>;
type CommandResponseType = "message" | "defer_message" | "update_message" | "modal" | "launch_activity";
type ResponseOptions = { withResponse?: boolean };
type MessageOptions<Field extends "content" | "embeds"> = Omit<GAT_MessageInteractionResponseData, Field> & Partial<Record<Field, never>> & ResponseOptions;
type ResponseResult<Options> = Options extends { withResponse: true } ? GAT_InteractionCallbackResponse :
    "withResponse" extends keyof Options ? true extends Options["withResponse"] ? GAT_InteractionCallbackResponse | void : void : void;
type RawResponse<Allowed extends ResponseType> = {
    raw<Type extends Allowed, Options extends ResponseOptions | undefined = undefined>(type: Type, data: ResponseData<Type>, options?: Options): Promise<ResponseResult<Options>>;
};
type ModalData = Omit<GAT_ModalInteractionResponseData, "components"> & { components: readonly ComponentInput<GAT_ModalInteractionResponseData["components"][number]>[] };
type FollowUpEditFields = Omit<GAT_MessageInteractionResponseData, "tts" | "poll">;
type FollowUpEditData = { [Field in keyof FollowUpEditFields]: FollowUpEditFields[Field] | null };
type CallbackMethods = Pick<Callback, "message" | "embeds" | "defer" | "update" | "modal" | "launchActivity" | "original" | "delete" | "followUp" | "getFollowUp" | "editFollowUp" | "deleteFollowUp">;

export type CommandCallback = CallbackMethods & RawResponse<CommandResponseType>;
export type ComponentCallback = CallbackMethods & Pick<Callback, "updateDeferred"> & RawResponse<CommandResponseType | "update_deferred_message">;

function postInitialResponse(rest: REST, id: string, token: string, type: ResponseType, data: ResponseData<ResponseType>, withResponse: boolean) {
    const query = withResponse ? "?with_response=true" : "";
    return rest.post<GAT_InteractionCallbackResponse | undefined>(`/interactions/${id}/${token}/callback${query}`, {
        body: { type: GAT_InteractionResponseTypeMap[type], data }
    });
}

function requireCallbackResponse(response: GAT_InteractionCallbackResponse | undefined): GAT_InteractionCallbackResponse {
    if (typeof response?.interaction?.id !== "string" || typeof response.interaction.type !== "number") {
        throw new AxiniteRESTError({ message: "Discord did not return a valid interaction callback response." }, undefined, undefined, undefined, "POST");
    }
    return response;
}

export default class Callback {
    private readonly rest = getRest();
    private _reply: boolean = false;
    private _hasOriginal = false;
    private _deferredMessagePending = false;
    private _initialReply?: Promise<GAT_InteractionCallbackResponse | void>;

    constructor(private id: string, private token: string, private readonly canUpdateComponentMessage = false) { }

    private async create(type: ResponseType, data: ResponseData<ResponseType>, withResponse: boolean): Promise<GAT_InteractionCallbackResponse | void> {
        const response = await postInitialResponse(this.rest, this.id, this.token, type, data, withResponse);
        this._reply = true;
        this._hasOriginal = type === "message" || type === "defer_message" || type === "update_message" || type === "update_deferred_message";
        this._deferredMessagePending = type === "defer_message";
        if (withResponse) return requireCallbackResponse(response);
    }

    async raw<Type extends ResponseType, Options extends ResponseOptions | undefined = undefined>(type: Type, data: ResponseData<Type>, options?: Options): Promise<ResponseResult<Options>>;
    async raw(type: ResponseType, data: ResponseData<ResponseType>, options?: ResponseOptions): Promise<GAT_InteractionCallbackResponse | void> {
        if (this._initialReply) await this._initialReply;
        const withResponse = options?.withResponse === true;
        if (this._reply) {
            if (withResponse) throw new AxiniteTypeError("withResponse is only available for the initial interaction response.");
            if (type !== "message" && type !== "update_message") throw new AxiniteTypeError(`The interaction already has an initial response. Cannot send ${type}.`);

            const { tts: _tts, flags, ...body } = data as GAT_MessageInteractionResponseData;
            const editableFlags = (flags ?? 0) & EDITABLE_MESSAGE_FLAGS;
            return this.edit(editableFlags !== 0 || flags === 0 ? { ...body, flags: editableFlags } : body);
        }

        if (!this.canUpdateComponentMessage && (type === "update_message" || type === "update_deferred_message")) {
            throw new AxiniteTypeError(`Cannot send ${type} as the initial response without a component message. Use message() or defer() first.`);
        }

        this._initialReply = this.create(type, data, withResponse);
        try {
            return await this._initialReply;
        } finally {
            this._initialReply = undefined;
        }
    }

    async message<Options extends MessageOptions<"content"> | undefined = undefined>(content: string, options?: Options): Promise<ResponseResult<Options>> {
        const { withResponse: _withResponse, ...data } = options ?? {};
        return this.raw("message", {
            content,
            ...data
        }, options);
    }

    async embeds<Options extends MessageOptions<"embeds"> | undefined = undefined>(embeds: Embed | Embed[], options?: Options): Promise<ResponseResult<Options>> {
        const { withResponse: _withResponse, ...data } = options ?? {};
        return this.raw("message", {
            "embeds": (Array.isArray(embeds) ? embeds : [embeds]).map(embed => embed.getJSON()),
            ...data
        }, options);
    }

    /**
     * Defers a new interaction response and shows a loading indicator.
     * Call this within 3 seconds, then use `message()`, `embeds()` or `update()` to complete the response.
     * @param ephemeral Whether the new response is visible only to the invoking user.
     */
    async defer<Options extends ResponseOptions | undefined = undefined>(ephemeral?: boolean, options?: Options): Promise<ResponseResult<Options>> {
        return this.raw("defer_message", {
            "flags": ephemeral ? 64 : 0
        }, options);
    }

    /**
     * Acknowledges a component interaction without showing a loading indicator.
     * Call this within 3 seconds, then use `update()` to update the component's message.
     */
    async updateDeferred<Options extends ResponseOptions | undefined = undefined>(options?: Options): Promise<ResponseResult<Options>> {
        return this.raw("update_deferred_message", null, options);
    }

    /**
     * Edits the original response after `message()`, `embeds()` or `defer()`.
     * As an initial response, updates only a message attached to a component interaction.
     */
    async update<Options extends ResponseOptions | undefined = undefined>(data: GAT_MessageInteractionResponseData, options?: Options): Promise<ResponseResult<Options>> {
        return this.raw("update_message", data, options);
    }

    async modal<Options extends ResponseOptions | undefined = undefined>(data: ModalData, options?: Options): Promise<ResponseResult<Options>> {
        return this.raw("modal", {
            ...data,
            "components": data.components.map(resolveComponent)
        }, options);
    }

    async launchActivity<Options extends ResponseOptions | undefined = undefined>(options?: Options): Promise<ResponseResult<Options>> {
        return this.raw("launch_activity", null, options);
    }

    private get webhookPath(): string {
        return `/webhooks/${this.rest.applicationId}/${this.token}`;
    }

    private async requireOriginal(): Promise<void> {
        if (this._initialReply) await this._initialReply;
        if (!this._hasOriginal) throw new AxiniteTypeError("This interaction has no original response message.");
    }

    /** Gets the original message after a message response or acknowledgement. */
    async original() {
        await this.requireOriginal();
        return await this.rest.get(`${this.webhookPath}/messages/@original`, { doNotCache: true });
    }

    private async edit(data: MSG_CreateMessageBody) {
        await this.requireOriginal();
        await this.rest.patch(`${this.webhookPath}/messages/@original`, {
            "body": data
        });
        this._deferredMessagePending = false;
    }

    /** Deletes the original message after a message response or acknowledgement. */
    async delete() {
        await this.requireOriginal();
        await this.rest.delete(`${this.webhookPath}/messages/@original`);
        this._hasOriginal = false;
        this._deferredMessagePending = false;
    }

    private async requireInitialResponse(): Promise<void> {
        if (this._initialReply) await this._initialReply;
        if (!this._reply) throw new AxiniteTypeError("Send an initial interaction response before using follow-up messages.");
    }

    private followUpPath(messageId: string): string {
        if (typeof messageId !== "string" || messageId.length === 0 || /\D/.test(messageId)) throw new AxiniteTypeError("Follow-up messages require a Discord message ID.");
        return `${this.webhookPath}/messages/${messageId}`;
    }

    /** Sends a new message after the original interaction response has been acknowledged. */
    async followUp(data: GAT_MessageInteractionResponseData): Promise<MSG_Message> {
        await this.requireInitialResponse();
        if (this._deferredMessagePending) throw new AxiniteTypeError("Complete the deferred response with message(), embeds() or update() before sending a follow-up message.");
        return this.rest.post<MSG_Message>(this.webhookPath, { body: data });
    }

    async getFollowUp(messageId: string): Promise<MSG_Message> {
        await this.requireInitialResponse();
        return this.rest.get<MSG_Message>(this.followUpPath(messageId), { doNotCache: true });
    }

    async editFollowUp(messageId: string, data: FollowUpEditData): Promise<MSG_Message> {
        await this.requireInitialResponse();
        return this.rest.patch<MSG_Message>(this.followUpPath(messageId), { body: data });
    }

    async deleteFollowUp(messageId: string): Promise<void> {
        await this.requireInitialResponse();
        await this.rest.delete<void>(this.followUpPath(messageId));
    }
}

export class AutocompleteCallback<T extends string | number = string | number> {
    private readonly rest = getRest();

    constructor(private id: string, private token: string) { }

    async send<Options extends ResponseOptions | undefined = undefined>(choices: CMD_ApplicationCommandOptionChoice<T>[], options?: Options): Promise<ResponseResult<Options>>;
    async send(choices: CMD_ApplicationCommandOptionChoice<T>[], options?: ResponseOptions): Promise<GAT_InteractionCallbackResponse | void> {
        const withResponse = options?.withResponse === true;
        const response = await postInitialResponse(this.rest, this.id, this.token, "autocomplete", { choices }, withResponse);
        if (withResponse) return requireCallbackResponse(response);
    }
}
