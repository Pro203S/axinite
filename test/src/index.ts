import Axinite, { ChatInputCommand, EntryPointCommand, MessageContextMenuCommand, UserContextMenuCommand } from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.registerCommand(
    new ChatInputCommand()
        .name("ping")
        .description("asdf"),
    async ({ interaction, callback }) => {
        await callback.create("message", {
            "content": "asdf"
        });

        await callback.edit({
            "content": "asdf2"
        });

        await callback.delete();
    }
);

app.registerCommand(new UserContextMenuCommand()
    .name("사용자"),
    async ({ interaction, callback }) => {

    }
);

app.registerCommand(new MessageContextMenuCommand()
    .name("메시지"),
    async ({ interaction, callback }) => {

    }
);

app.registerCommand(new EntryPointCommand()
    .name("엔트리")
    .handler("app_handler")
    .description("asdf")
    .integrationTypes(["guild_install", "user_install"]),
    async ({ interaction, callback }) => {

    }
);


await app.login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));
