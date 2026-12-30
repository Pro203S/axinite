import Axinite, { ChatInputCommand, Component, ModalComponent } from "../../dist/index.js";

const commandName = "interaction-test";
const updateButtonId = "interaction_test_update";
const modalButtonId = "interaction_test_open_modal";
const followUpButtonId = "interaction_test_follow_up";
const selectId = "interaction_test_select";
const modalId = "interaction_test_modal";
const inputId = "interaction_test_input";
const privateReply = { "flags": 64, "allowed_mentions": { "parse": [] } };
const choices = ["apple", "banana", "cherry"].map(value => ({ "name": value, value }));

export function registerInteractionTests(app: Axinite): void {
    const buttons = new Component("action_row")
        .addComponent(new Component("button").style("primary").customId(updateButtonId).label("응답 갱신"))
        .addComponent(new Component("button").style("secondary").customId(modalButtonId).label("모달 열기"))
        .addComponent(new Component("button").style("success").customId(followUpButtonId).label("후속 메시지 테스트"))
        .getJSON();
    const select = new Component("action_row")
        .addComponent(new Component("string_select").customId(selectId).placeholder("항목 선택").set({ "options": choices.map(({ name, value }) => ({ "label": name, value })) }))
        .getJSON();
    const modal = {
        "custom_id": modalId,
        "title": "Interaction 모달 테스트",
        "components": [new ModalComponent("label").label("메시지").component(new ModalComponent("text_input").customId(inputId).style("short").set({ "max_length": 120 }))]
    };

    app.registerCommand(new ChatInputCommand().name(commandName).description("Gateway Interaction 수신을 테스트합니다").option("string", option => option.name("fruit").description("자동완성 항목을 선택합니다").autocomplete()), async ({ interaction, callback }) => {
        const option = interaction.data.options?.find(option => option.name === "fruit");
        const selected = option?.type === 3 ? `\n자동완성 선택: ${option.value}` : "";
        await callback.message(`슬래시 명령 수신 성공${selected}`, { ...privateReply, "components": [buttons, select] });
    });

    app.registerAutocomplete(commandName, async ({ interaction, callback }) => {
        const focused = interaction.data.options.find(option => option.focused);
        const query = focused?.type === 3 ? focused.value.toLowerCase() : "";
        await callback.send(choices.filter(({ value }) => value.startsWith(query)));
    });

    app.registerComponent("button", updateButtonId, async ({ callback }) => {
        await callback.updateDeferred();
        await callback.update({ "content": "버튼 수신 및 원본 응답 갱신 성공" });
    });

    app.registerComponent("string_select", selectId, async ({ interaction, callback }) => {
        await callback.update({ "content": `셀렉트 수신 성공: ${interaction.data.values?.join(", ") ?? "선택 없음"}` });
    });

    app.registerComponent("button", modalButtonId, async ({ callback }) => {
        await callback.modal(modal);
    });

    app.registerModal(modalId, async ({ interaction, callback }) => {
        const label = interaction.data.components.find(component => component.type === 18 && component.component.custom_id === inputId);
        const input = label?.type === 18 && label.component.type === 4 ? label.component.value : "";
        await callback.message(`모달 제출 수신 성공\n입력: ${input}`, privateReply);
    });

    app.registerComponent("button", followUpButtonId, async ({ callback }) => {
        await callback.defer(true);
        await callback.message("후속 메시지 테스트 중");
        const sent = await callback.followUp({ ...privateReply, "content": "후속 메시지 생성" });
        const received = await callback.getFollowUp(sent.id);
        const edited = await callback.editFollowUp(received.id, { "content": "후속 메시지 수정" });
        await callback.deleteFollowUp(edited.id);
        await callback.message("후속 메시지 생성·조회·수정·삭제 성공");
    });
}

if (import.meta.main) {
    const { config } = await import("./env.ts");
    const app = new Axinite(config);
    registerInteractionTests(app);

    try {
        await app.login(({ user }) => console.log(`${user.username} 로그인 완료 | /${commandName}`));
    } catch (error) {
        await app.logout();
        throw error;
    }
}
