# 가위바위보 (RPS) 진행 상황

## 목표
- `docs/r_plan.md` 및 `docs/r_spec.md`에 따라 `games/rps/`에 캠퍼스 가위바위보(5라운드 대결) 웹 게임을 구현한다.

## 완료 항목
- [x] HTML 기본 구조 작성 (`games/rps/index.html`)
- [x] CSS 스타일링 및 반응형 적용 (`games/rps/style.css`)
- [x] JavaScript 게임 로직·상태 관리·DOM 연동 구현 (`games/rps/script.js`)
- [ ] 브라우저 실행 테스트 및 체크리스트(R01~R09) 검증

## 변경 파일
- `games/rps/index.html`: 시작 화면, 점수판, 대결 카드, 결과/최종 결과(`aria-live="polite"`), 이모지 선택 버튼(`✌️`, `✊`, `✋`) 및 진행 버튼(`#next-btn`, `#quit-btn`, `#restart-btn`) 구조 작성
- `games/rps/style.css`: 다크 테마(`#0F172A` / `#1E293B`), 승·패·무 색상, 최소 44×44px 버튼, 이모지 크기 확대(`.choice-value`, `.choice-btn`), `.btn-next`(에메랄드 강조)·`.btn-danger`(종료 버튼) 스타일, 키보드 포커스, 모바일/PC(768px) 반응형 레이아웃 적용
- `games/rps/script.js`: `judgeRound` / `judgeFinal` / `getComputerChoice` 및 `ready → choosing → judging → review / finished` 상태 전환, `CHOICE_ICON_MAP` 이모지 표시, 진행 중 `quitGame()` 종료 처리 구현

## 테스트 결과
- **실행 성공**: 없음
- **실패**: 없음
- **미실행**: 로컬 환경에 Node.js 및 Python 실행 환경이 없어 CLI 단위 테스트와 브라우저 렌더링·동작 테스트(R01~R09 체크리스트)를 아직 실행하지 못함

## 다음 작업
- 브라우저에서 `games/rps/index.html`을 열어 시작 → 5라운드 진행 → 종료 → 재시작 흐름 확인
- 개발자 도구 모바일 뷰(320, 360, 390, 768, 1024, 1440px)에서 가로 스크롤·버튼 겹침 여부 및 키보드(Tab, Enter/Space) 조작 테스트
