# 커맨드 TODO

- [x] **자동완성 요청 처리** — 커맨드 이름으로 등록된 핸들러를 실행하고 `callback.send()`로 추천값을 전송한다. 자동완성 입력 옵션의 `value`와 `focused`도 타입에 반영했다. [이벤트 처리](src/main/index.ts#L64) · [응답 전송](src/commands/callback.ts#L102)
- [x] **전역 커맨드 캐시를 앱별로 분리** — 같은 작업 디렉터리에서 두 앱을 실행하면 두 번째 앱의 등록이 건너뛰어지거나 기존 등록이 빈 목록으로 덮어써진다. 전역 캐시를 `appId`별로 저장하고 조회한다. [커맨드 동기화](src/main/index.ts#L173)
- [ ] **모달 제출 처리** — `MODAL_SUBMIT` 이벤트에서 `custom_id`로 핸들러를 찾아 실행한다. [이벤트 처리](src/main/index.ts#L72)
- [ ] **커맨드 입력 옵션 타입 수정** — 일반 커맨드 실행의 입력값 `value`와 하위 커맨드가 포함된 실행·자동완성 요청의 중첩 `options`를 모델링한다. [Gateway 타입](src/api/gateway.ts#L174)
