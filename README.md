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
    .registerCommand({
        "name": "ping",
        "description": "pong!"
    }, async ({ sender }) => {
        return await reply(new Embed()
            .color("#d93fff")
            .title("퐁!")
            .description(`${sender.name}님은 퐁입니다.`));
    })
    .registerEvent("GUILD_MEMBER_ADD", async (member) => {
        return await send("channel id", `${member.name}님이 들어왔어요.`);
    })
    .login(({ user }) => console.log(user.name + "로 로그인!"));

Channels.get("채널 ID");
Guilds.get("길드 ID");

```
