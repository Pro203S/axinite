import Axinite, { ChatInputCommand, Client, Presence } from "../../dist/index.js";
import { config } from "./env.ts";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            await callback.defer();
            await callback.defer();
            await callback.message("pong");
        }
    )
    .login(async ({ user }) => {
        console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);
        const channels = await Client.getChannelInfo("1478551678104899705", ["voice_start_time"]);

        Client.setPresence(
            new Presence()
                .afk()
                .since(new Date())
                .activity((activity) => activity)
        );
    });