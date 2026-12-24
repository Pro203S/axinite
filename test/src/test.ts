import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import Axinite, { ApplicationCommandOption, ChatInputCommand, Component, Embed, EntryPointCommand, MessageContextMenuCommand, ModalComponent, UserContextMenuCommand } from "../../dist";
import { config } from "./env";
import { checkDeferredUpdate } from "./interactionTiming";

const ephemeral = 1 << 6;
const componentsV2 = 1 << 15;
const privateReply = { "flags": ephemeral, "allowed_mentions": { "parse": [] } };
const previewImage = "https://cdn.discordapp.com/embed/avatars/0.png";
const choices = [{ "label": "예", "value": "yes" }, { "label": "아니요", "value": "no" }];

// 서버 없이 확인할 수 있는 빌더의 JSON 변환과 첨부 파일 참조를 검증한다.
deepStrictEqual(new Component("button").style("primary").customId("ax_json").label("확인").getJSON(), { "type": 2, "style": 1, "custom_id": "ax_json", "label": "확인" });
deepStrictEqual(new Component("button").style("premium").skuId("123").getJSON(), { "type": 2, "style": 6, "sku_id": "123" });
deepStrictEqual(new Component("file").set({ "file": { "url": "attachment://sample.txt" }, "spoiler": true }).getJSON(), { "type": 13, "file": { "url": "attachment://sample.txt" }, "spoiler": true });
deepStrictEqual(new Component("channel_select").customId("ax_json_channels").set({ "channel_types": ["guild_text", "guild_voice"] }).getJSON().channel_types, [0, 2]);
strictEqual(new Component("thumbnail").set({ "media": { "url": previewImage }, "size": "large_responsive" }).getJSON().size, 0);
strictEqual(new Component("separator").set({ "spacing": "large" }).getJSON().spacing, 2);
strictEqual(new ModalComponent("text_input").style("paragraph").customId("ax_json_input").getJSON().style, 2);
console.log("컴포넌트 직렬화 검사 통과");

// 로그인하면 테스트 앱의 커맨드 목록을 동기화한다.
const app = new Axinite(config);

const responseButtons = new Component("action_row")
    .addComponent(new Component("button").style("primary").label("즉시 수정").customId("ax_update"))
    .addComponent(new Component("button").style("secondary").label("응답 지연 후 수정").customId("ax_deferred_update"))
    .addComponent(new Component("button").style("secondary").label("3.5초 뒤 수정").customId("ax_deferred_update_late"))
    .addComponent(new Component("button").style("danger").label("이 테스트 메시지 삭제").customId("ax_delete"))
    .addComponent(new Component("button").style("link").label("Discord 문서").url("https://docs.discord.com/developers/components/reference"))
    .getJSON();

app.registerCommand(new ChatInputCommand().name("ping").description("임베드 응답과 버튼 콜백을 테스트합니다."), async ({ callback }) => {
    const title = "Axinite 응답 테스트";
    await callback.embeds(
        new Embed()
            .title(title)
            .description("버튼으로 이 응답을 수정하거나 삭제할 수 있습니다.")
            .color("#f128ad"), { ...privateReply, "components": [responseButtons] }
    );

    const original = await callback.original();
    strictEqual(original?.embeds?.[0]?.title, title);
});

app.registerComponent("button", "ax_update", async ({ callback }) => {
    await callback.raw("update_message", { "content": "즉시 수정 완료", "embeds": [], "components": [responseButtons] });
});

app.registerComponent("button", "ax_deferred_update", async ({ interaction, callback }) => {
    await checkDeferredUpdate(interaction, () => callback.raw("update_deferred_message", undefined));
    const content = "응답 지연 후 수정 완료";
    await callback.edit({ content, "embeds": [], "components": [responseButtons] });

    const original = await callback.original();
    strictEqual(original?.content, content);
});

app.registerComponent("button", "ax_deferred_update_late", async ({ interaction, callback }) => {
    await checkDeferredUpdate(interaction, () => callback.raw("update_deferred_message", undefined), "delayed");
    await sleep(3500);

    const content = "3.5초 뒤 수정 완료";
    await callback.edit({ content, "embeds": [], "components": [responseButtons] });

    const original = await callback.original();
    strictEqual(original?.content, content);
});

app.registerComponent("button", "ax_delete", async ({ callback }) => {
    await callback.raw("update_deferred_message", undefined);
    await callback.delete();
});

const optionCommand = "interaction-test";
const inspectOptions = new ApplicationCommandOption("sub_command").name("inspect").description("입력값과 resolved 데이터를 확인합니다.")
    .option(new ApplicationCommandOption("string").name("query").description("문자열 자동완성").maxLength(100).autocomplete())
    .option(new ApplicationCommandOption("integer").name("count").description("정수 자동완성").autocomplete())
    .option(new ApplicationCommandOption("number").name("ratio").description("실수 자동완성").autocomplete())
    .option(new ApplicationCommandOption("boolean").name("enabled").description("불리언 입력"))
    .option(new ApplicationCommandOption("user").name("user").description("사용자 입력"))
    .option(new ApplicationCommandOption("channel").name("channel").description("채널 입력"))
    .option(new ApplicationCommandOption("role").name("role").description("역할 입력"))
    .option(new ApplicationCommandOption("mentionable").name("mentionable").description("멘션 대상 입력"))
    .option(new ApplicationCommandOption("attachment").name("file").description("첨부 파일 입력"));

const nestedCommand = new ChatInputCommand().name(optionCommand).description("중첩된 커맨드 실행과 자동완성을 테스트합니다.")
    .option("sub_command_group", group => group.name("options").description("입력 옵션을 테스트합니다.").option(inspectOptions));

app.registerCommand(nestedCommand, async ({ interaction, callback }) => {
    await callback.defer(true);

    const group = interaction.data.options?.[0];
    const options = group?.type === 2 ? group.options[0]?.options ?? [] : [];
    const fields = options.map(option => `${option.name} (${option.type}) = ${JSON.stringify(option.value)}`);
    const resolved = Object.keys(interaction.data.resolved ?? {}).join(", ") || "없음";
    const content = [`resolved = ${resolved}`, ...fields].join("\n");

    await callback.edit({ content, "allowed_mentions": { "parse": [] } });
    const original = await callback.original();
    strictEqual(original?.content, content);
});

app.registerAutocomplete(optionCommand, async ({ interaction, callback }) => {
    const group = interaction.data.options[0];
    const options = group?.type === 2 ? group.options[0]?.options ?? [] : [];
    const focused = options.find(option => option.focused);

    if (focused?.type === 3) {
        const query = focused.value.toLowerCase();
        await callback.send(["apple", "banana", "cherry", "discord"].filter(value => value.startsWith(query)).map(value => ({ "name": value, value })));
        return;
    }

    if (focused?.type === 4 || focused?.type === 10) {
        const candidates = focused.type === 4 ? [-10, -1, 0, 1, 10, 100] : [0.25, 0.5, 1.25, 2.5, 10.5];
        await callback.send(candidates.filter(value => String(value).startsWith(String(focused.value))).map(value => ({ "name": String(value), value })));
        return;
    }

    await callback.send([]);
});

const selectMenus = [
    { "type": "string_select", "component": new Component("string_select").customId("ax_string_select").placeholder("문자열 선택").set({ "options": choices }) },
    { "type": "user_select", "component": new Component("user_select").customId("ax_user_select").placeholder("사용자 선택") },
    { "type": "role_select", "component": new Component("role_select").customId("ax_role_select").placeholder("역할 선택") },
    { "type": "mentionable_select", "component": new Component("mentionable_select").customId("ax_mentionable_select").placeholder("멘션 대상 선택") },
    { "type": "channel_select", "component": new Component("channel_select").customId("ax_channel_select").placeholder("텍스트 채널 선택").set({ "channel_types": ["guild_text"] }) },
] as const;

for (const { type, component } of selectMenus) {
    app.registerComponent(type, component.getJSON().custom_id, async ({ interaction, callback }) => {
        const values = interaction.data.values?.join(", ") || "없음";
        const resolved = Object.keys(interaction.data.resolved ?? {}).join(", ") || "없음";
        await callback.message(`${type}\nvalues = ${values}\nresolved = ${resolved}`, privateReply);
    });
}

const inputModal = {
    "custom_id": "ax_input_modal",
    "title": "입력 컴포넌트 테스트",
    "components": [
        new ModalComponent("text_display").content("내용을 입력하고 제출 결과를 확인해 주세요."),
        new ModalComponent("label").label("내용").component(new ModalComponent("text_input").customId("feedback").style("paragraph").set({ "max_length": 1000 })),
        new ModalComponent("label").label("동의").component(new ModalComponent("checkbox").customId("agree").set({ "default": false })),
        new ModalComponent("label").label("첨부 파일").component(new ModalComponent("file_upload").customId("upload").required(false).set({ "min_values": 0, "max_values": 1 })),
        new ModalComponent("label").label("색상").component(new ModalComponent("color_picker").customId("color").set({ "default": 0xf128ad })),
    ],
};

const choiceModal = {
    "custom_id": "ax_choice_modal",
    "title": "선택 컴포넌트 테스트",
    "components": [
        new ModalComponent("label").label("단일 선택").component(new ModalComponent("radio_group").customId("radio").set({ "options": choices })),
        new ModalComponent("label").label("복수 선택").component(new ModalComponent("checkbox_group").customId("checkboxes").set({ "options": choices })),
        new ModalComponent("label").label("문자열").component(new ModalComponent("string_select").customId("string_choice").set({ "options": choices })),
        new ModalComponent("label").label("역할").component(new ModalComponent("role_select").customId("role_choice").required(false)),
        new ModalComponent("label").label("멘션 대상").component(new ModalComponent("mentionable_select").customId("mentionable_choice").required(false)),
    ],
};

const entityModal = {
    "custom_id": "ax_entity_modal",
    "title": "사용자와 채널 테스트",
    "components": [
        new ModalComponent("label").label("사용자").component(new ModalComponent("user_select").customId("user_choice")),
        new ModalComponent("label").label("채널").component(new ModalComponent("channel_select").customId("channel_choice").set({ "channel_types": ["guild_text"] })),
    ],
};

const modals = [inputModal, choiceModal, entityModal];
const modalRow = new Component("action_row");

for (const modal of modals) {
    modalRow.addComponent(new Component("button").style("success").customId(modal.custom_id).label(modal.title));

    app.registerComponent("button", modal.custom_id, async ({ callback }) => {
        await callback.modal(modal);
    });

    app.registerModal(modal.custom_id, async ({ interaction, callback }) => {
        const inputs = interaction.data.components.flatMap(component => {
            if (component.type === 18) return [component.component];
            if (component.type === 1) return component.components;
            if (component.type === 10) return [];
            return [component];
        });
        const fields = inputs.map(input => `${input.custom_id} = ${JSON.stringify("values" in input ? input.values : input.value)}`);
        const resolved = Object.keys(interaction.data.resolved ?? {}).join(", ") || "없음";
        const content = [modal.title, `resolved = ${resolved}`, ...fields].join("\n").slice(0, 1900);
        await callback.message(content, privateReply);
    });
}

app.registerCommand(new ChatInputCommand().name("modal").description("커맨드에서 입력 모달을 엽니다."), async ({ callback }) => {
    await callback.modal(inputModal);
});

const menu = new Component("overflow_menu").set({
    "groups": [{
        "label": "테스트 메뉴", "components": [
            new Component("menu_action_item").style("default").customId("ax_menu_action").label("메뉴 콜백 확인").getJSON(),
            new Component("menu_action_item").style("link").url("https://docs.discord.com/developers/components/reference").label("Discord 문서").getJSON(),
        ]
    }],
});

const section = new Component("section")
    .addComponent(new ModalComponent("text_display").content("컴포넌트 테스트\n셀렉트에서 항목을 선택하거나 버튼으로 모달을 열어 보세요."))
    .accessory(new Component("thumbnail").set({ "media": { "url": previewImage }, "size": "small" }));
const gallery = new Component("media_gallery").set({ "items": [{ "media": { "url": previewImage }, "description": "Discord 기본 아바타" }] });
const collapsible = new Component("collapsible").set({ "items": [{ "label": "미디어 갤러리", "components": [gallery.getJSON()] }] });

const layout = new Component("container").set({ "accent_color": 0xf128ad })
    .addComponent(section)
    .addComponent(new Component("separator").set({ "spacing": "large" }))
    .addComponent(modalRow.addComponent(menu));

for (const { component } of selectMenus) {
    layout.addComponent(new Component("action_row").addComponent(component));
}

layout.addComponent(collapsible);

app.registerComponent("menu_action_item", "ax_menu_action", async ({ callback }) => {
    await callback.message("메뉴 액션 콜백 수신", privateReply);
});

app.registerCommand(new ChatInputCommand().name("components").description("Components V2와 모든 셀렉트 유형을 테스트합니다."), async ({ callback }) => {
    await callback.raw("message", { "flags": ephemeral | componentsV2, "components": [layout.getJSON()] });
});

app.registerCommand(new UserContextMenuCommand().name("사용자 테스트"), async ({ interaction, callback }) => {
    const { target_id, resolved } = interaction.data;
    const user = target_id && resolved?.users?.[target_id];
    await callback.message(user ? `사용자 = ${user.username} (${user.id})` : `사용자 ID = ${target_id ?? "없음"}`, privateReply);
});

app.registerCommand(new MessageContextMenuCommand().name("메시지 테스트"), async ({ interaction, callback }) => {
    const { target_id, resolved } = interaction.data;
    const message = target_id && resolved?.messages?.[target_id];
    await callback.message(message ? `메시지 = ${message.content.slice(0, 1500)} (${message.id})` : `메시지 ID = ${target_id ?? "없음"}`, privateReply);
});

app.registerCommand(new EntryPointCommand().name("엔트리").description("Activity 실행 콜백을 테스트합니다.").handler("app_handler"), async ({ callback }) => {
    await callback.raw("launch_activity", undefined);
});

await app.login(({ user }) => {
    console.log(`${user.username} 로그인 완료`);
    console.log("/ping, /interaction-test options inspect, /components, /modal, 사용자 테스트, 메시지 테스트를 사용할 수 있습니다.");
});
