# AGENTS.md

## Scope of Work

- Strictly follow the user's requested scope.
- Do not implement features, refactor code, or modify files unrelated to the request.
- Do not make unsolicited improvements, even if they appear beneficial.
- If additional changes are necessary outside the requested scope, ask for permission before proceeding.
- Preserve existing functionality unless explicitly requested otherwise.
- Never modify this document without explicit permission.

## Code Standards

- Follow the existing project structure, coding style, and naming conventions.
- Write clean, readable, maintainable, and type-safe code.
- Avoid unnecessary abstractions and overengineering.
- Do not introduce unnecessary dependencies.
- Do not install, remove, or upgrade dependencies without explicit permission.
- Do not use deprecated APIs or libraries.
- Verify API compatibility with the versions installed in the project.
- Preserve backward compatibility unless explicitly instructed otherwise.

## Error Handling

- Use `AxiniteTypeError` for invalid types, values, ranges, and missing required input.
- Use `AxiniteRESTError` for Discord REST request failures and invalid REST responses.
- Use `AxiniteGatewayError` for Discord Gateway connection, session, dispatch, and rate-limit failures.
- Use `AxiniteError` for other library-originated failures. Apply the same classes when rejecting promises, and propagate existing Axinite errors unchanged.

## Framework Development

- Keep the public API simple, intuitive, and consistent.
- Separate internal implementation details from public APIs.
- Do not expose internal modules unless necessary.
- Follow the official Discord API documentation.
- Respect Discord API rate limits and gateway requirements.
- Never hardcode bot tokens, credentials, or other sensitive information.

## Testing and Validation

- Run relevant tests, type checks, and builds after making changes.
- Add or update tests when necessary to validate the requested changes.
- Do not modify unrelated tests.
- Do not weaken or remove tests merely to make them pass.
- Do not claim that a test passed unless it was actually executed successfully.
- Report any failures or environmental limitations clearly.

## Git and Commit Rules

- Never create commits unless explicitly requested.
- Never push changes without explicit permission.
- Do not overwrite or revert existing user changes.
- All commit messages must strictly follow this format:

  `<type>: <message>`

- The type must be written in lowercase English.
- The message must be written primarily in Korean.
- Technical terms, identifiers, and library names may remain in English.
- Do not include a scope, emoji, or trailing period.

Allowed commit types:

| Type | Description |
|---|---|
| `feat` | 새로운 기능 추가 |
| `fix` | 버그 수정 |
| `chore` | 기타 유지보수 작업 |
| `docs` | 문서 수정 |
| `refactor` | 코드 구조 개선 |
| `perf` | 성능 개선 |
| `test` | 테스트 추가 및 수정 |
| `style` | 코드 스타일 수정 |
| `build` | 빌드 시스템 수정 |
| `ci` | CI/CD 설정 수정 |
| `revert` | 이전 변경 사항 되돌리기 |

Valid examples:

- `feat: 슬래시 커맨드 등록 기능 추가`
- `fix: Gateway 재연결 오류 수정`
- `chore: 프로젝트 초기 설정`
- `refactor: 이벤트 핸들러 구조 개선`
- `perf: REST 요청 처리 성능 개선`
- `docs: Client 사용 예제 추가`
- `test: 커맨드 실행 테스트 추가`

Invalid examples:

- `feat(core): 커맨드 등록 기능 추가`
- `Feat: 커맨드 등록 기능 추가`
- `feat: Add command registration`
- `✨ feat: 커맨드 등록 기능 추가`

## Communication

- Respond to the user in Korean unless requested otherwise.
- Clearly summarize the changes made.
- Report test and build results accurately.
- Disclose any limitations, unresolved issues, or assumptions.
- If unrelated issues are discovered, report them without modifying them.
- Stop working once the requested task is completed.
