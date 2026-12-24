# 테트리스 (Tetris) 진행 상황

## 목표
- `docs/t_plan.md` 및 `docs/t_spec.md`에 따라 `games/tetris/`에 1:1 AI 대전 테트리스 웹 게임을 구현한다.

## 완료 항목
- [x] HTML 기본 구조 작성 (`games/tetris/index.html`)
- [x] CSS 스타일링 및 반응형 적용 (`games/tetris/style.css`)
- [x] JavaScript 게임 로직·AI·DOM 연동 구현 (`games/tetris/script.js`)
- [ ] 브라우저 실행 테스트 및 체크리스트(CT01~CT10, UI-C01~UI-C05) 검증

## 변경 파일
- `games/tetris/index.html`: 난이도 선택·시작/재시작 헤더, 플레이어/AI 듀얼 보드, Hold/Next/점수/콤보/공격 대기 게이지, 상태 배너(`aria-live="polite"`), 모바일 터치 컨트롤러, PC 키보드 안내 구성
- `games/tetris/style.css`: 다크 네온 아케이드 테마, 공격 대기 빨간 바+숫자 병행, `44×44px` 이상 터치 버튼, 모바일(상단 AI 미니보드·중앙 플레이어 보드·하단 터치)/PC(768px 이상 좌우 듀얼 보드) 반응형 적용
- `games/tetris/script.js`: `READY / PLAYING / GAME_OVER` 상태, 7-Bag 생성, 이동·회전(Wall Kick)·하드드롭·고스트·Hold, 공격량/콤보/대기열 상쇄/회색 방해 줄, 난이도별 AI 휴리스틱 및 KO 판정 구현

## 테스트 결과
- **실행 성공**: 없음
- **실패**: 없음
- **미실행**: 로컬 환경에 Node.js·Python 및 브라우저 자동화 도구(`chrome_devtools`)가 없어 단위 테스트와 브라우저 동작·반응형 테스트(CT01~CT10, UI-C01~UI-C05)를 실행하지 못함

## 다음 작업
- 브라우저에서 `games/tetris/index.html`을 열어 난이도 선택 → 시작 → 줄 삭제/공격 상쇄/방해 블록 → KO 종료 → 다시 시작 확인
- 개발자 도구(320, 360, 390, 768, 1024, 1440px)에서 두 보드 겹침·가로 스크롤 여부 및 모바일 터치/PC 키보드 조작 확인
