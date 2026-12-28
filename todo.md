# TODO

## Interaction

- [ ] **후속 메시지 API 추가** — `Callback`에 `followUp()`, `getFollowUp()`, `editFollowUp()`, `deleteFollowUp()`을 추가한다. 조회는 캐시를 우회한다. [Discord 후속 메시지 API](https://docs.discord.com/developers/interactions/receiving-and-responding#followup-messages)
- [ ] **`with_response` 지원** — 최초 콜백에 `withResponse: true`를 지정하면 `?with_response=true`를 보내고 `GAT_InteractionCallbackResponse`를 반환한다. 기본 호출은 `void`를 반환한다. [Discord 최초 응답 API](https://docs.discord.com/developers/interactions/receiving-and-responding#create-interaction-response)
- [ ] **HTTP Interaction 엔드포인트 및 서명 검증** — 앱의 공개 키로 `X-Signature-Timestamp`와 원본 요청 본문에 대한 `X-Signature-Ed25519`를 검증한다. 검증에 실패하면 `401`을 반환하고, 검증된 일반 Interaction은 기존 핸들러로 전달한다. [Discord 서명 검증](https://docs.discord.com/developers/interactions/overview#security-and-authorization)
- [ ] **`PING`에 `PONG`으로 응답** — 서명이 유효한 `type: 1` 요청에 HTTP `200`과 JSON `{ "type": 1 }`을 반환한다. [Discord PING 응답](https://docs.discord.com/developers/interactions/overview#acknowledging-ping-requests)
- [ ] 인터렉션 받는 HTTP 서버 지원 추가
- [ ] **Interaction 파일 첨부 전송** — `Callback`에서 첨부 메타데이터와 실제 파일을 함께 전송할 수 있도록 한다. 파일 컴포넌트의 `attachment://` 참조도 지원한다.

## Gateway

- [ ] 현재의 `registerEvent`보다 쉬운 이벤트 등록 만들기 (`registerEvent("GUILD_DELETE", (guild) => {})`)
- [ ] 길드, 메시지, 채널 등을 캐시 (LRU, TTL)
- [ ] **활동 없는 Presence 설정** — 활동을 추가하지 않고 상태만 변경하거나, 빈 활동 목록을 보내 기존 활동을 모두 지울 수 있도록 한다.
- [ ] **음성 채널 입장·이동·퇴장** — Gateway의 음성 상태 변경 패킷을 사용하는 API를 추가한다.

- 메시지 캐시: LRU + TTL
- 유저 캐시: LRU
- 길드 캐시: Map
- 채널 캐시: Map
- REST Rate Limit 캐시: TTL

## 길드

- [ ] **길드 채널 관리** — 길드 채널 조회·생성·수정 API를 구현한다.
- [ ] **길드 캐시 TTL 제거** — 길드 정보와 미리보기 캐시가 시간에 따라 만료되지 않도록 한다.

## 테스트

- [ ] **`/ping` 응답 흐름 수정** — `defer()`를 한 번만 호출하고 `edit()`으로 원본 응답을 완료한다.
- [ ] **Gateway 테스트 실행 경로 연결** — `bun run test`에서 `test/src/test_gateway.ts`도 실행할 수 있도록 한다.
