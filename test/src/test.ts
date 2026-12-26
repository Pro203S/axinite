import Axinite, { ChatInputCommand, Client } from "../../dist";
import { config } from "./env";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            await callback.defer();
            await callback.message("pong");
        }
    )
    .login(async ({ user }) => {
        console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);
        const channels = await Client.getChannelInfo("1478551678104899705", ["voice_start_time"]);
        
    });