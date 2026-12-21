import Axinite, { ChatInputCommand, UserContextMenuCommand } from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.registerCommand(
    new ChatInputCommand()
        .name("ping")
        .description("asdf")
        .option("string", option => option.name("string").description("string 값")),
    (interaction) => {
        console.log(interaction);
        return "asdf";
    }
);
const cmd = new UserContextMenuCommand()
    .name("이름");

app.registerCommand(cmd, (interaction) => {
        console.log(interaction);
        return "asdf";
    }
);

await app.login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));
