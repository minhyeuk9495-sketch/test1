# 블랙잭 (Blackjack) 진행 상황

## 목표
- `docs/b_plan.md` 및 `docs/b_spec.md`에 따라 `games/blackjack/`에 1인용 교육용 웹 블랙잭 게임을 구현한다.

## 완료 항목
- [x] HTML 기본 구조 작성 (`games/blackjack/index.html`)
- [x] CSS 스타일링 및 반응형 적용 (`games/blackjack/style.css`)
- [x] JavaScript 게임 로직·상태 관리·DOM 연동 구현 (`games/blackjack/script.js`)
- [ ] 브라우저 실행 테스트 및 체크리스트(T01~T12, UI-C01~UI-C05) 검증

## 변경 파일
- `games/blackjack/index.html`: 딜러/플레이어 영역, 점수 배지, 카드 목록, 상태/결과(`aria-live="polite"`), `히트`·`스탠드`·`새 게임` 버튼 구성
- `games/blackjack/style.css`: 다크 녹색 테마(`#071E15` / `#0F3827`), 카드 앞면/뒷면 스타일, `44×44px` 이상 버튼, 포커스 표시, 모바일(세로)/PC(768px 이상 좌우) 반응형 적용
- `games/blackjack/script.js`: 52장 덱 셔플(`B01`), A 자동 전환(`B02`), 내추럴 블랙잭(`B03`), 히트·버스트(`B04`), 딜러 17 규칙(`B05`), 승·패·동점 판정(`B06`), `isBusy` 연타 방지 및 초기화(`B07`) 구현

## 테스트 결과
- **실행 성공**: 없음
- **실패**: 없음
- **미실행**: 로컬 환경에 Node.js·Python 및 브라우저 자동화 도구(`chrome_devtools`)가 없어 단위 테스트와 브라우저 UI·반응형 테스트(T01~T12, UI-C01~UI-C05)를 실행하지 못함

## 다음 작업
- 브라우저에서 `games/blackjack/index.html`을 열어 `새 게임` → `히트`/`스탠드` → 버스트·딜러 17 규칙·블랙잭·동점 판정 및 재시작 확인
- 개발자 도구(320, 360, 390, 768, 1024, 1440px)에서 가로 스크롤·겹침 여부 및 키보드(Tab, Enter/Space) 조작 확인
