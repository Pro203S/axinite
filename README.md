# Axinite

Discord 봇 프레임워크  

|English|한국어|
|-|-|
|[Getting Started](./docs/en/gettingStarted.md)|[시작하기](./docs/ko/gettingStarted.md)|
|[Registering a Command](./docs/en/registerCommand.md)|[명령어 등록하기](./docs/ko/registerCommand.md)|
|[Managing Guilds](./docs/en/guilds.md)|[길드 관리](./docs/ko/registerCommand.md)|

```typescript
import Axinite, { ChatInputCommand, type AxiniteConfig } from "axinite";

const config: AxiniteConfig = {
    "appId": "643945264868098049",
    "token": "Y0u4.D1sC04d.B0t.T0k3N"
}

new Axinite(config)
    .registerCommand(
        new ChatInputCommand()
            .name("ping")
            .description("pong"),
        async ({ interaction, callback }) => {
            return await callback.message(`your name is ${interaction.member?.user?.username}`);
        }
    )
    .login(({ user }) => console.log(`logged in as ${user.username}#${user.discriminator}`));
```
