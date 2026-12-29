import Axinite from './main/index.js';

//#region commands
export { default as ChatInputCommand } from './commands/builders/chatInput.js';
export { default as EntryPointCommand } from './commands/builders/entryPoint.js';
export { default as MessageContextMenuCommand } from './commands/builders/messageContextMenu.js';
export { default as UserContextMenuCommand } from './commands/builders/userContextMenu.js';
export { default as ApplicationCommandOption } from './commands/option.js';
export { PermissionBits, AllPermissions } from './commands/permissions.js';

//#endregion

//#region errors
export { default as AxiniteError } from './errors/AxiniteError.js';
export { default as AxiniteGatewayError } from './errors/AxiniteGatewayError.js';
export { default as AxiniteRESTError } from './errors/AxiniteRESTError.js';
export { default as AxiniteTypeError } from './errors/AxiniteTypeError.js';
export { default as AxiniteListenerError } from './errors/AxiniteListenerError.js';

//#endregion

//#region gateway
export { default as Client } from './gateway/client.js';
export { GatewayIntentBits, GatewayAllIntents } from './gateway/intent.js';
export { GAT_MessageComponentTypeMap as MessageComponentType, } from './gateway/types.js';

export type {
    GAT_ApplicationCommandInteractionResponse, GAT_AutocompleteInteractionResponse, GAT_DeferredMessageInteractionResponse,
    GAT_DeferredUpdateMessageInteractionResponse, GAT_InteractionCallbackResponse, GAT_InteractionResponse, GAT_LaunchActivityInteractionResponse,
    GAT_MessageInteractionResponse, GAT_MessageInteractionResponseData, GAT_ModalInteractionResponse, GAT_PongInteractionResponse,
    GAT_UpdateMessageInteractionResponse
} from './gateway/types.js';

//#endregion

//#region lib
export { default as BitWise } from './lib/bitwise.js';

//#endregion

//#region messages
export { default as Component } from './messages/builders/component.js';
export { default as Embed } from './messages/builders/embed.js';
export { default as ModalComponent } from './messages/builders/modalComponent.js';
export { MSG_ButtonStyle as ButtonStyle } from './messages/types.js';

//#endregion

//#region users
export { default as Presence } from './users/builders/presence.js';

//#endregion

// listener
export { default as Listener } from './api/listener.js';

// main
export type { AxiniteConfig } from './main/index.js';
export default Axinite;