import Axinite, { ChatInputCommand, Guilds } from "../../dist";
import { config } from "./env";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            callback.message("pong");
        }
    )
    .login(({ user }) => console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`));

const guild = await Guilds.get("1316069828108226590");
console.log((await guild.preview()));