# TODO

## Interaction

- [ ] **`with_response` 지원** — 최초 콜백에 `withResponse: true`를 지정하면 `?with_response=true`를 보내고 `GAT_InteractionCallbackResponse`를 반환한다. 기본 호출은 `void`를 반환한다. [Discord 최초 응답 API](https://docs.discord.com/developers/interactions/receiving-and-responding#create-interaction-response)
- [ ] **Interaction 파일 첨부 전송** — `Callback`에서 첨부 메타데이터와 실제 파일을 함께 전송할 수 있도록 한다. 파일 컴포넌트의 `attachment://` 참조도 지원한다.

### HTTP 리스너

- [ ] **PING 응답** — 서명이 유효한 `PING` 요청에 `200 OK`와 `Content-Type: application/json`, `{"type":1}` 본문을 반환한다. [Discord 엔드포인트 검증](https://docs.discord.com/developers/interactions/overview#acknowledging-ping-requests)
- [ ] **REST 콜백 응답** — `Callback`을 사용하는 Interaction의 원래 HTTP 요청에는 본문 없이 `202 Accepted`를 반환하고, 최초 콜백을 수신 후 3초 안에 전송한다. [Discord Interaction 응답](https://docs.discord.com/developers/interactions/receiving-and-responding#responding-to-an-interaction)
- [ ] **서명 검증 순서** — JSON 파싱 전에 타임스탬프와 원본 요청 바이트로 Ed25519 서명을 검증한다. 서명이 없거나 유효하지 않으면 `401`을 반환한다. [Discord 서명 검증](https://docs.discord.com/developers/interactions/overview#validating-security-request-headers)
- [ ] **시작·종료와 오류 처리** — 포트 충돌 등 서버 시작 오류를 호출자에게 전달하고, 요청 처리 및 핸들러 오류를 처리한다. HTTP 리스너를 명시적으로 종료할 수 있게 하고, `logout()`과의 동작을 정한다.
- [ ] **인스턴스별 설정** — 각 HTTP 리스너가 자신을 생성한 `Axinite` 인스턴스의 공개 키와 REST 클라이언트를 사용하도록 한다.
- [ ] **Discord 연동 확인** — Developer Portal에서 Interactions Endpoint URL을 등록하고 명령어, 자동완성, 메시지 컴포넌트, 모달 제출이 정상적으로 처리되는지 확인한다.

## Gateway

- [ ] 현재의 `registerEvent`보다 쉬운 이벤트 등록 만들기 (`registerEvent("GUILD_DELETE", (guild) => {})`)
- [ ] 길드, 메시지, 채널 등을 캐시 (LRU, TTL)
- [ ] **음성 채널 입장·이동·퇴장** — Gateway의 음성 상태 변경 패킷을 사용하는 API를 추가한다.

- 메시지 캐시: LRU + TTL
- 유저 캐시: LRU
- 길드 캐시: Map
- 채널 캐시: Map
- REST Rate Limit 캐시: TTL
