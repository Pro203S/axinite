import Axinite, { ButtonStyle, ChatInputCommand, EntryPointCommand, MessageComponentType, MessageContextMenuCommand, UserContextMenuCommand, Embed, ModalComponent } from "../../dist";
import { config } from "./env";

const app = new Axinite(config);

app.registerCommand(
    new ChatInputCommand()
        .name("ping")
        .description("asdf")
        .option("string", (option) => option.name("value1").description("string").autocomplete())
        .option("number", (option) => option.name("value2").description("string").autocomplete())
        .option("channel", (option) => option.name("value3").description("string")),
    async ({ interaction, callback }) => {
        await callback.embeds(
            new Embed()
                .title("제목")
                .color("#f128ad"),
            {
                "components": [{
                    "type": 1,
                    "components": [{
                        "type": MessageComponentType.button,
                        "custom_id": "custom_id",
                        "style": ButtonStyle.primary,
                        "label": "asdf"
                    }]
                }]
            }
        );

        await callback.edit({
            "content": "asdfasdf"
        });
    }
);

app.registerCommand(
    new ChatInputCommand()
        .name("modal")
        .description("show modal"),
    async ({ interaction, callback }) => {
        await callback.modal({
            "custom_id": "custom_id",
            "title": "모달",
            "components": [
                new ModalComponent("text_display").content("아래에 내용을 입력해 주세요."),
                new ModalComponent("label").label("내용").component(new ModalComponent("text_input").customId("content").style("short"))
            ]
        });
    }
)

app.registerAutocomplete("ping", ({ interaction, callback }) => {
    console.log(interaction.data.options);
});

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

app.registerModal("custom_id", async ({ interaction, callback }) => {
    callback.message("```json\n" + JSON.stringify(interaction.data, null, 2) + "\n```");
});

await app.login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));
