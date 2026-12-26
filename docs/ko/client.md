# Axinite - Gateway 이벤트 전송

Discord의 [Send Events](https://docs.discord.com/developers/events/gateway-events#send-events)에 있는 이벤트들을 보내는 방법입니다.  
Identify, Resume, Heartbeat는 Axinite에서 자동으로 핸들됩니다.  

## 이벤트 전송하기

`Client`를 사용해 이벤트를 전송할 수 있습니다.  

> [!IMPORTANT]  
> 봇이 로그인에 성공한 뒤에 이용할 수 있습니다.  

`Client`는 `setPresence`, `getGuildMembers`, `getSoundboardSounds`, `getChannelInfo` 4개의 함수를 이용할 수 있습니다.  

### setPresence

봇의 현재 활동 중, 온라인 상태 등을 변경할 수 있습니다.  
