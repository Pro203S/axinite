import Axinite, { AxiniteRESTError, ChatInputCommand, Client, Embed, Presence } from "../../dist/index.js";
import { config } from "./env.ts";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            try {
                await callback.message("message");
                await callback.followUp({ "content": "asdf" });
            } catch (err) {
                console.error(err instanceof AxiniteRESTError ? JSON.stringify(err.response, null, 4) : (err as any).message);
                throw err;
            }
        }
    )
    .registerEvent("MESSAGE_DELETE", (message) => {
        console.log(message);
    })
    .login(async ({ user }) => {
        console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);
    });
