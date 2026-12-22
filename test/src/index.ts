import Axinite, { ChatInputCommand, EntryPointCommand, MessageContextMenuCommand, UserContextMenuCommand } from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.registerCommand(
    new ChatInputCommand()
        .name("ping")
        .description("asdf")
        .option("string", option => option.name("string").description("string 값").autocomplete()),
    (interaction) => JSON.stringify(interaction, null, 4)
);

app.registerCommand(new UserContextMenuCommand()
    .name("사용자"), (interaction) => JSON.stringify(interaction, null, 4)
);

app.registerCommand(new MessageContextMenuCommand()
    .name("메시지"), (interaction) => JSON.stringify(interaction, null, 4)
);

app.registerCommand(new EntryPointCommand()
    .name("엔트리")
    .handler("app_handler")
    .description("asdf")
    .integrationTypes(["guild_install", "user_install"]), (interaction) => JSON.stringify(interaction, null, 4)
);


await app.login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));
