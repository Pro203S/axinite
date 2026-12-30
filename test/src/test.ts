import Axinite, { AxiniteRESTError, ChatInputCommand, Guild } from "../../dist/index.js";
import { config } from "./env.ts";

const app = new Axinite(config)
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
    );

app.login(async ({ user }) => {
    console.log(`logged in as ${user.global_name ?? user.username}#${user.discriminator}`);
});

const guild = await Guild.get("1478551678104899705");
console.log(await guild.member("718377723176812555"));