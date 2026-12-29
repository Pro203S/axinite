import Axinite, { AxiniteRESTError, ChatInputCommand, Client, Embed, Listener, Presence } from "../../dist/index.js";
import { config } from "./env.ts";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            try {
                await callback.message("message");
            } catch (err) {
                console.error(err instanceof AxiniteRESTError ? JSON.stringify(err.response, null, 4) : (err as any).message);
                throw err;
            }
        }
    )
    .login(async ({ user }) => {
        console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);


    });

const listener = new Listener({
    "secure": false,
    "port": 8080
});

await listener.listen();
console.log("listening on 8080");