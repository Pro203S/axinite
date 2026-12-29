# Axinite - 명령어 등록하기

Discord 봇에 애플리케이션 명령어를 등록하는 방법을 알아봅니다.  
[참고: Discord 공식 문서](https://docs.discord.com/developers/interactions/application-commands#registering-a-command)  

## 명령어 만들기

Discord에는 총 4개의 애플리케이션 명령어 유형이 있습니다.  

|유형|설명|
|-|-|
|CHAT_INPUT|슬래시(/) 명령어|
|USER|사용자를 우클릭 했을 때 나오는 명령어|
|MESSAGE|메시지를 우클릭 했을 때 나오는 명령어|
|PRIMARY_ENTRY_POINT|앱의 활동을 시작할 수 있는 명령어|

이 명령어들은 각각 `ChatInputCommand`, `UserContextMenuCommand`, `MessageContextMenuCommand`, `EntryPointCommand`로 만들 수 있습니다.  

이들은 전부 클래스이며, `new ChatInputCommand()`꼴로 사용할 수 있습니다.  

코드 예시:
```typescript
import { ChatInputCommand } from 'axinite';

// Making a Chat Input Command
new ChatInputCommand()
    .name("name")
    .description("description") // default description
    .description({
        "en-US": "english description",
        "ko": "korean description"
    });
```

설정할 수 있는 옵션들은 [Discord 공식 문서](https://docs.discord.com/developers/interactions/application-commands#create-global-application-command)의 **JSON Params**에서 찾아보실 수 있습니다.  
`name_localization`, `description_localization`은 각각 `name`, `description` 함수에 통합되어있습니다.  

길드 명령어는 클래스 생성자의 인수에 길드 ID를 넣어 만들 수 있습니다.  

코드 예시:
```typescript
import { ChatInputCommand } from 'axinite';

// Making a Guild Command
new ChatInputCommand("unique-guild-id")
    .name("name")
    .description("description");
```

### 명령어에 옵션 추가

명령어에 옵션은 아래와 같은 방법으로 추가할 수 있습니다.  

```typescript
import { ChatInputCommand } from 'axinite';

new ChatInputCommand()
    .name("name")
    .description("description")
    // This method adds an option.
    .option("string", (option) => option
        .name("string")
        .description("input any string")
    )
    // You can add up to 25 options.
    .option("integer", (option) => option
        .name("integer")
        .description("input any integer")
        .required()
    );
```

애플리케이션 명령어 옵션의 자세한 설명은 [Discord 공식 문서](https://docs.discord.com/developers/interactions/application-commands#application-command-object-application-command-option-structure)를 참고해주세요.  

## 명령어 등록하기

위에서 4개의 클래스를 이용하여 명령어를 만들었습니다.  
이 명령어를 등록하는 방법을 알아봅니다.  

Axinite의 인스턴스에 `registerCommand` 함수를 사용하여 등록할 수 있습니다.  

`registerCommand`는 첫 번째 인수로 명령어 클래스를 받습니다.  
`ChatInputCommand`, `UserContextMenuCommand`, `MessageContextMenuCommand`, `EntryPointCommand`가 첫 번째 인수로 들어올 수 있습니다.  

두 번째 인수는 명령어 콜백입니다.  
콜백의 인수로는 상호작용 데이터, 콜백할 수 있는 클래스를 가진 오브젝트가 전달됩니다.  

코드 예시:
```typescript
import Axinite, { ChatInputCommand } from "axinite";

new Axinite(config)
    // Registers an application command.
    .registerCommand(
        // Command info
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        // Command interaction callback
        async ({ interaction, callback }) => {
            return await callback.message(`your name is ${interaction.member?.user?.username}`);
        }
    );
```

`interaction`의 타입은 [Discord 공식 문서](https://docs.discord.com/developers/interactions/receiving-and-responding#interaction-object-interaction-structure)에서 자세히 알아보실 수 있습니다.  

`callback`은 후술할 `Callback` 클래스의 인스턴스가 주어지며, 이 클래스로 상호작용에 답장, 메시지 수정 등을 진행할 수 있습니다.  

### Callback 클래스

이 클래스는 상호작용에 답장, 답장한 메시지 수정, 답장한 메시지 삭제를 지원합니다.  

상호작용에 답장하기 위해 아래 함수들을 사용하실 수 있습니다.  

|함수명|설명|
|-|-|
|message|텍스트 메시지 전송|
|embeds|임베드 메시지 전송|
|defer|메시지 답장 지연|
|modal|모달 띄우기|
|launchActivity|활동 실행하기|
|raw|커스텀 데이터 전송|

최초 응답을 보낸 뒤에는 `message()`, `embeds()`, `update()`로 원본 응답을 수정할 수 있습니다. `original()`은 원본 응답을 조회하고, `delete()`는 원본 응답을 삭제합니다.

`update()`에는 수정할 필드만 전달할 수 있습니다. [Discord 메시지 수정 문서](https://docs.discord.com/developers/resources/webhook#edit-webhook-message-json/form-params)

`delete` 함수를 사용한 뒤에는 이 메시지에 관련해 아무 작업도 수행할 수 없게 됩니다.  

코드 예시:
```typescript
import Axinite, { ChatInputCommand } from "axinite";

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            // Reply to interaction
            await callback.message(`your name is ${interaction.member?.user?.username}`);

            // Edit replied message
            await callback.message("blablabla");

            // Delete replied message
            await callback.delete();
        }
    );
```

#### 후속 메시지

최초 응답을 보낸 뒤 `callback.followUp(data)`로 새 메시지를 보낼 수 있습니다. `defer()`를 사용했다면 `message()`, `embeds()`, `update()` 중 하나로 로딩 응답을 먼저 완료합니다. [Discord 후속 메시지 문서](https://docs.discord.com/developers/interactions/receiving-and-responding#followup-messages)

|함수|설명|
|-|-|
|`followUp(data)`|후속 메시지를 보내고 생성된 메시지를 반환합니다.|
|`getFollowUp(messageId)`|캐시를 우회해 후속 메시지를 조회합니다.|
|`editFollowUp(messageId, data)`|후속 메시지를 수정하고 수정된 메시지를 반환합니다.|
|`deleteFollowUp(messageId)`|후속 메시지를 삭제합니다.|

명령어 핸들러에서 `followUp()`이 반환한 메시지의 `id`로 조회·수정·삭제할 수 있습니다.

```typescript
await callback.defer();
await callback.message("처리가 완료됐습니다.");

const followUp = await callback.followUp({ content: "추가 안내입니다." });
const current = await callback.getFollowUp(followUp.id);
await callback.editFollowUp(current.id, { content: "안내 내용이 갱신됐습니다." });
await callback.deleteFollowUp(current.id);
```
