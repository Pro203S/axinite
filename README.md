# axinite

Discord 봇을 멋지게 만드는 프레임워크  

```typescript
import Axinite, { AxiniteConfig, reply, send } from 'axinite';

// 봇 설정
const config: AxiniteConfig = {
    "token": "your Discord bot token",
    "appId": "your Discord bot ID"
};

// 예제 봇
new Axinite(config)
    .registerCommand(new ChatInputCommand()
        .name("ping")
        .description("pong!"),
        (interaction) => {
            return new Embed()
                .color("#d93fff")
                .title("퐁!")
                .description(`${member.username}님은 퐁입니다.`);
        })
    .registerEvent("GUILD_MEMBER_ADD", async (member) => {
        return await send("channel id", `${member.username}님이 들어왔어요.`);
    })
    .login(({ user }) => console.log(`${user.username}#${user.discriminator}로 로그인!`));

Messages.send("채널 ID", "데이터");
Channels.get("채널 ID");
Guilds.get("길드 ID");

```
