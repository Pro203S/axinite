# TODO

## Interaction

- [ ] **후속 메시지 API 추가** — `Callback`에 `followUp()`, `getFollowUp()`, `editFollowUp()`, `deleteFollowUp()`을 추가한다. 조회는 캐시를 우회한다. [Discord 후속 메시지 API](https://docs.discord.com/developers/interactions/receiving-and-responding#followup-messages)
- [ ] **`with_response` 지원** — 최초 콜백에 `withResponse: true`를 지정하면 `?with_response=true`를 보내고 `GAT_InteractionCallbackResponse`를 반환한다. 기본 호출은 `void`를 반환한다. [Discord 최초 응답 API](https://docs.discord.com/developers/interactions/receiving-and-responding#create-interaction-response)
- [ ] **HTTP Interaction 엔드포인트 및 서명 검증** — 앱의 공개 키로 `X-Signature-Timestamp`와 원본 요청 본문에 대한 `X-Signature-Ed25519`를 검증한다. 검증에 실패하면 `401`을 반환하고, 검증된 일반 Interaction은 기존 핸들러로 전달한다. [Discord 서명 검증](https://docs.discord.com/developers/interactions/overview#security-and-authorization)
- [ ] **`PING`에 `PONG`으로 응답** — 서명이 유효한 `type: 1` 요청에 HTTP `200`과 JSON `{ "type": 1 }`을 반환한다. [Discord PING 응답](https://docs.discord.com/developers/interactions/overview#acknowledging-ping-requests)
- [ ] 인터렉션 받는 HTTP 서버 지원 추가
- [ ] 현재의 `registerEvent`보다 쉬운 이벤트 등록 만들기 (지금 raw data 받는 형식 말고 따로 parse해서 받기)
