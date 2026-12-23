# 커맨드 TODO

- [ ] **자동완성 요청 처리** — `APPLICATION_COMMAND_AUTOCOMPLETE` 이벤트를 등록된 핸들러에 연결하고, 생성한 추천값을 Discord에 응답한다. [이벤트 처리](src/main/index.ts#L62)
- [ ] **모달 제출 처리** — `MODAL_SUBMIT` 이벤트에서 `custom_id`로 핸들러를 찾아 실행한다. [이벤트 처리](src/main/index.ts#L66)
- [ ] **후속 메시지 전송** — 최초 응답 이후 새 메시지를 보낼 수 있도록 콜백 API를 추가한다. [콜백 API](src/commands/callback.ts)
- [ ] **커맨드 입력 옵션 타입 수정** — `interaction.data.options`에 런타임 입력값 `value`, 중첩 `options`, 자동완성용 `focused`를 표현한다. [Gateway 타입](src/api/gateway.ts#L174)
- [ ] **임베드 배열 응답 수정** — `callback.embeds()`에 배열을 넘겨도 모든 임베드를 직렬화해 전송한다. [임베드 응답](src/commands/callback.ts#L41)
- [x] **서버별 커맨드 등록** — 빌더의 `guildId`로 서버별 등록과 핸들러 조회를 처리하고, `command_${guildId}` 키에 등록 상태를 캐시한다. [서버별 등록](src/main/index.ts#L162)
