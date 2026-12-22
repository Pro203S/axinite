import { GAT_InteractionResponseTypeMap, type GAT_InteractionCallbackResponse, type GAT_InteractionResponseData } from "../api/gateway";
import type REST from "../api/REST";
import type { MSG_CreateMessageBody } from "../messages/types";

export default class Callback {
    constructor(
        private rest: REST,
        private id: string,
        private token: string
    ) { }

    async create<T extends keyof typeof GAT_InteractionResponseTypeMap>(type: T, data: GAT_InteractionResponseData<typeof GAT_InteractionResponseTypeMap[T]>) {
        await this.rest.post<GAT_InteractionCallbackResponse>(`/interactions/${this.id}/${this.token}/callback`, {
            "body": {
                "type": GAT_InteractionResponseTypeMap[type],
                data
            }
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

    async delete(): Promise<void> {
        await this.rest.delete(`/webhooks/${this.rest.applicationId}/${this.token}/messages/@original`);
        return;
    }
}
