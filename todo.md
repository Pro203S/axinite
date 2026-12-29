# TODO

## Interaction

- [ ] **`with_response` 지원** — 최초 콜백에 `withResponse: true`를 지정하면 `?with_response=true`를 보내고 `GAT_InteractionCallbackResponse`를 반환한다. 기본 호출은 `void`를 반환한다. [Discord 최초 응답 API](https://docs.discord.com/developers/interactions/receiving-and-responding#create-interaction-response)
- [ ] **Interaction 파일 첨부 전송** — `Callback`에서 첨부 메타데이터와 실제 파일을 함께 전송할 수 있도록 한다. 파일 컴포넌트의 `attachment://` 참조도 지원한다.

## Gateway

- [ ] 현재의 `registerEvent`보다 쉬운 이벤트 등록 만들기 (`registerEvent("GUILD_DELETE", (guild) => {})`)
- [ ] 길드, 메시지, 채널 등을 캐시 (LRU, TTL)
- [ ] **음성 채널 입장·이동·퇴장** — Gateway의 음성 상태 변경 패킷을 사용하는 API를 추가한다.

- 메시지 캐시: LRU + TTL
- 유저 캐시: LRU
- 길드 캐시: Map
- 채널 캐시: Map
- REST Rate Limit 캐시: TTL
