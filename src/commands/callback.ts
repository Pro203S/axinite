import { GAT_InteractionResponseTypeMap, type GAT_InteractionCallbackResponse, type GAT_InteractionResponseData, type GAT_ModalInteractionResponseData } from "../api/gateway.js";
import { getRest } from "../api/REST.js";
import { resolveComponent, type ComponentInput } from "../messages/builders/componentFields.js";
import type Embed from "../messages/builders/embed.js";
import type { MSG_CreateMessageBody } from "../messages/types.js";
import type { CMD_ApplicationCommandOptionChoice } from "./types.js";

export default class Callback {
    private readonly rest = getRest();

    constructor(private id: string, private token: string) { }

    private async create<T extends keyof typeof GAT_InteractionResponseTypeMap>(type: T, data: GAT_InteractionResponseData<(typeof GAT_InteractionResponseTypeMap)[T]>) {
        await this.rest.post<GAT_InteractionCallbackResponse>(
            `/interactions/${this.id}/${this.token}/callback`,
            {
                body: {
                    type: GAT_InteractionResponseTypeMap[type],
                    data
                }
            }
        );
    }

    async raw<K extends keyof typeof GAT_InteractionResponseTypeMap>(type: K, data: GAT_InteractionResponseData<(typeof GAT_InteractionResponseTypeMap)[K]>) {
        await this.create(type, data);
        return;
    }

    async message(content: string, options?: Omit<GAT_InteractionResponseData<4>, "content">) {
        await this.create("message", {
            content,
            ...options
        });
        return;
    }

    async embeds(embeds: Embed | Embed[], options?: Omit<GAT_InteractionResponseData<4>, "embeds">) {
        await this.create("message", {
            "embeds": (Array.isArray(embeds) ? embeds : [embeds]).map(embed => embed.getJSON()),
            ...options
        });
        return;
    }

    async defer(ephemeral?: boolean) {
        await this.create("defer_message", {
            "flags": ephemeral ? 64 : 0
        });
        return;
    }

    async modal(data: Omit<GAT_ModalInteractionResponseData, "components"> & { "components": readonly ComponentInput<GAT_ModalInteractionResponseData["components"][number]>[] }) {
        await this.create("modal", {
            ...data,
            "components": data.components.map(resolveComponent)
        });
        return;
    }

    async launchActivity() {
        await this.create("launch_activity", null);
        return;
    }

    async original() {
        return await this.rest.get(`/webhooks/${this.rest.applicationId}/${this.token}/messages/@original`);
    }

    async edit(data: MSG_CreateMessageBody) {
        await this.rest.patch(`/webhooks/${this.rest.applicationId}/${this.token}/messages/@original`, {
            "body": data
        });
        return;
    }

    async delete() {
        await this.rest.delete(`/webhooks/${this.rest.applicationId}/${this.token}/messages/@original`);
        return;
    }
}

export class AutocompleteCallback<T extends string | number = string | number> {
    private readonly rest = getRest();

    constructor(private id: string, private token: string) { }

    private async create<T extends keyof typeof GAT_InteractionResponseTypeMap>(
        type: T,
        ...[data]: GAT_InteractionResponseData<
            typeof GAT_InteractionResponseTypeMap[T]
        > extends null | undefined
            ? [data?: null | undefined]
            : [data: GAT_InteractionResponseData<typeof GAT_InteractionResponseTypeMap[T]>]
    ) {
        await this.rest.post<GAT_InteractionCallbackResponse>(
            `/interactions/${this.id}/${this.token}/callback`,
            {
                body: {
                    type: GAT_InteractionResponseTypeMap[type],
                    data
                }
            }
        );
    }

    async send(choices: CMD_ApplicationCommandOptionChoice<T>[]) {
        return await this.create("autocomplete", { choices });
    }
}
