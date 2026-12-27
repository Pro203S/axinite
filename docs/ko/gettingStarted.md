# Axinite - 시작하기

`Axinite`를 사용해주셔서 감사합니다!  

`Axinite`는 Discord 봇을 만들기 쉽게 디자인한 라이브러리입니다.  
다른 라이브러리처럼 설치해 사용할 수 있습니다.  

## 라이브러리 설치

```sh
npm i axinite
```

위 명령어로 Axinite를 설치할 수 있습니다.  

## 봇 로그인

먼저 `new Axinite()`로 Axinite의 인스턴스를 생성해야합니다.  
생성자에는 봇의 토큰, 애플리케이션 ID 등을 받는 JSON이 들어갑니다.  

생성자의 JSON 파라미터는 아래와 같습니다.  

|키|타입|설명|
|-|-|-|
|token|string|Discord 봇의 토큰입니다.|
|tokenType|?string|토큰의 유형입니다. 기본값은 `Bot`입니다.|
|publicKey|?string|Interaction을 검증할 때 사용하는 공개 키 입니다. 자세한 사항은 [Discord 공식 문서](https://docs.discord.com/developers/interactions/overview)를 참고해주세요.|
|apiVersion|?number|Discord API의 버전입니다. 기본값은 `10`입니다.|
|appId|string|Discord 봇의 애플리케이션 ID입니다.|
|intents|?\(number \| [GatewayIntentBits](#gateway-intent)[]\)|봇의 Intent입니다. 기본값은 `0`입니다.|
|shardCount|?\(number \| `"auto"`\)|봇의 샤드 수입니다. 자세한 사항은 [Discord 공식 문서](https://docs.discord.com/developers/events/gateway#sharding)를 참고해주세요. 기본값은 `"auto"`입니다.|
|cacheTime|?number|fetch한 데이터를 캐시할 길이(초)입니다. 기본값은 `7200`(2시간)입니다.|
|ignoreInteractionError|?boolean|`true`이면 Interaction 처리 중 발생한 오류를 무시합니다. 기본값은 `false`입니다.|

코드 예시:
```typescript
// 사용하는 것들 가져오기
import Axinite, { type AxiniteConfig } from "axinite";

// Axinite 설정 정의
const config: AxiniteConfig = {
    "appId": "643945264868098049",
    "token": "Y0u4.D1sC04d.B0t.T0k3N",
    "ignoreInteractionError": true
}

// Axinite 인스턴스 생성
new Axinite(config)
    // 봇에 로그인
    .login(({ user }) => console.log(user.name + "#" + user.discriminator + "로 로그인!"));
```

## Gateway Intent

봇이 Gateway에서 받을 이벤트입니다.  
자세한 사항은 [Discord 공식 문서](https://docs.discord.com/developers/events/gateway#gateway-intents)를 참고해주세요.  

사용 가능한 값들은 아래와 같습니다.  

```text
GUILDS
GUILD_MEMBERS
GUILD_MODERATION
GUILD_EXPRESSIONS
GUILD_INTEGRATIONS
GUILD_WEBHOOKS
GUILD_INVITES
GUILD_VOICE_STATES
GUILD_PRESENCES
GUILD_MESSAGES
GUILD_MESSAGE_REACTIONS
GUILD_MESSAGE_TYPING
DIRECT_MESSAGES
DIRECT_MESSAGE_REACTIONS
DIRECT_MESSAGE_TYPING
MESSAGE_CONTENT
GUILD_SCHEDULED_EVENTS
AUTO_MODERATION_CONFIGURATION
AUTO_MODERATION_EXECUTION
GUILD_MESSAGE_POLLS
DIRECT_MESSAGE_POLLS
```

이 값들에 대해 받는 이벤트 목록은 [Discord 공식 문서](https://docs.discord.com/developers/events/gateway#list-of-intents)를 참고해주세요.  

코드 예시:
```typescript
import Axinite, { type AxiniteConfig } from "axinite";

const config: AxiniteConfig = {
    "appId": "643945264868098049",
    "token": "Y0u4.D1sC04d.B0t.T0k3N",
    "intents": ["GUILDS", "GUILD_MEMBERS"]
}

new Axinite(config)
    .login(({ user }) => console.log(user.name + "#" + user.discriminator + "로 로그인!"));
```

모든 Intent를 사용하고 싶다면, `GatewayAllIntents`를 가져와 사용하실 수 있습니다.  

## 더 읽어보기

다른 문서를 읽어보고 싶으시면 [README.md의 테이블](./../../README.md)에서 원하시는 문서를 찾아보세요.  
