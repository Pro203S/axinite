import Axinite, { ChatInputCommand } from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.registerCommand(new ChatInputCommand(), (interaction) => {
    return "asdf";
});

await app.login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));
