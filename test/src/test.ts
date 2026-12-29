import Axinite, { AxiniteRESTError, ChatInputCommand, Client, Embed, Presence } from "../../dist/index.js";
import { config } from "./env.ts";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            try {
                const now = Date.now();
                await callback.defer();
                await callback.message(Date.now() - now + "ms");
                await new Promise(r => setTimeout(r, 1000));
                await callback.message(Date.now() - now + "ms");
                await new Promise(r => setTimeout(r, 1000));
                await callback.embeds([
                    new Embed()
                        .title("제목")
                        .color("#fff")
                ])
            } catch (err) {
                console.error(err instanceof AxiniteRESTError ? JSON.stringify(err.response, null, 4) : (err as any).message);
                throw err;
            }
        }
    )
    .login(async ({ user }) => {
        console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);


    });