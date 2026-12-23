# 커맨드 및 Gateway TODO

## 커맨드

- [x] **전역 커맨드 캐시를 앱별로 분리** — 같은 작업 디렉터리에서 두 앱을 실행하면 두 번째 앱의 등록이 건너뛰어지거나 기존 등록이 빈 목록으로 덮어써진다. 전역 캐시를 `appId`별로 저장하고 조회한다. [커맨드 동기화](src/main/index.ts#L193)
- [x] **Interaction 핸들러 오류 처리** — Interaction 디스패치에서 핸들러가 동기적으로 던진 오류와 비동기 Promise 거부를 처리하고 기록한다. [Interaction 디스패치](src/main/index.ts#L35) · [이벤트 발행](src/lib/eventEmitter.ts#L36)
- [x] **자동완성 핸들러를 등록 범위별로 조회** — 커맨드 이름과 등록 범위로 핸들러를 찾는다. 서버 커맨드는 `registerAutocomplete()`의 세 번째 인수에 서버 ID를 지정한다. [자동완성 조회](src/main/index.ts#L68) · [자동완성 등록](src/main/index.ts#L94)
- [x] **임베드 배열 직렬화 수정** — `callback.embeds()`에 넘긴 배열의 각 임베드를 단일 임베드와 같은 방식으로 직렬화한다. [임베드 응답](src/commands/callback.ts#L41)
- [ ] **모달 제출 처리** — `MODAL_SUBMIT` 이벤트에서 `custom_id`로 핸들러를 찾아 실행한다. `Label`에 중첩된 입력값과 선택 필드인 `resolved`를 받을 수 있도록 기존 모달 제출 타입을 재사용한다. [이벤트 처리](src/main/index.ts#L75) · [모달 제출 타입](src/messages/types.ts#L376) · [Discord 모달 제출 구조](https://docs.discord.com/developers/interactions/receiving-and-responding#interaction-object-modal-submit-data-structure)
- [ ] **커맨드 입력 옵션 타입 수정** — 실행과 자동완성에서 옵션 종류별 `value`, 재귀적인 `options`, 선택 필드인 `focused`를 표현한다. 일반 커맨드의 `resolved`도 선택 필드로 모델링한다. [Gateway 타입](src/api/gateway.ts#L174) · [Discord 입력 옵션 구조](https://docs.discord.com/developers/interactions/receiving-and-responding#interaction-object-application-command-interaction-data-option-structure)
- [x] **선택 메뉴 응답값 타입 수정** — 선택 메뉴의 `values`에 들어오는 문자열과 Snowflake ID를 `string[]`으로 표현한다. [컴포넌트 Interaction 타입](src/api/gateway.ts#L209) · [Discord 컴포넌트 응답 구조](https://docs.discord.com/developers/interactions/receiving-and-responding#interaction-object-message-component-data-structure)

## Gateway

- [x] **치명적 종료 시 READY 대기 해제** — `4004` 등 치명적인 종료 코드가 발생하면 샤드 종료 사유를 `login(handler)`에 전달하고 연결 상태를 정리한다. [샤드 종료](src/gateway/shard.ts#L88) · [로그인 대기](src/main/index.ts#L165) · [Discord 종료 코드](https://docs.discord.com/developers/topics/opcodes-and-status-codes#gateway-gateway-close-event-codes)
- [x] **로그아웃 시 진행 중인 로그인 취소** — 커맨드 동기화 중 `logout()`을 호출하면 로그인 대기가 중단된다. 동기화가 완료된 뒤에도 취소 상태를 확인해 Gateway 연결을 막는다. [로그인](src/main/index.ts#L140) · [로그아웃](src/main/index.ts#L186)
- [x] **READY 전 Presence 업데이트 처리** — 각 샤드가 준비되면 대기 중인 최신 Presence를 전송한다. [Presence 업데이트](src/main/index.ts#L124) · [샤드 전송](src/gateway/index.ts#L129)
- [x] **연결별 Gateway 전송 한도 적용** — 각 연결에서 60초당 최대 120개 프레임을 전송하고 Heartbeat와 인증용 전송량을 확보한다. 한도에 도달한 일반 프레임은 전송할 수 있을 때까지 대기한다. [샤드 전송](src/gateway/shard.ts#L131) · [Discord Gateway 전송 한도](https://docs.discord.com/developers/events/gateway#rate-limiting)

## 테스트

- [ ] **로컬 회귀 테스트 추가** — 모의 REST와 로컬 WebSocket을 사용해 커맨드 동기화, Interaction 응답, Identify·Resume, 로그인 취소를 반복 검증한다. [현재 통합 예제](test/src/index.ts)
