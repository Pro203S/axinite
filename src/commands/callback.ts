import { GAT_InteractionResponseTypeMap, type GAT_InteractionCallbackResponse, type GAT_InteractionResponseData } from "../api/gateway";
import type REST from "../api/REST";
import type Embed from "../messages/builders/embed";
import type { MSG_CreateMessageBody } from "../messages/types";
import type { CMD_ApplicationCommandOptionChoice } from "./types";

export default class Callback {
    constructor(
        private rest: REST,
        private id: string,
        private token: string
    ) { }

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

    async message(content: string, options?: Omit<GAT_InteractionResponseData<4>, "content">) {
        await this.create("message", {
            content,
            ...options
        });
        return;
    }

    async embeds(embeds: Embed | Embed[], options?: Omit<GAT_InteractionResponseData<4>, "embeds">) {
        const e: Embed[] = [];
        if (!("length" in embeds)) e.push(embeds);

        await this.create("message", {
            "embeds": e.map(v => v.getJSON()),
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
    constructor(
        private rest: REST,
        private id: string,
        private token: string
    ) { }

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
