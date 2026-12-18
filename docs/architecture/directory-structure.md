# Santa Little Mission 디렉터리 구조 초안

현재는 저장소 루트에서 Vite를 실행한다. 스테이지 1의 실제 경로는 [src/games/gift_stack/gift_stack.jsx](../../src/games/gift_stack/gift_stack.jsx)다. 아래는 백엔드 통합 후의 목표 구조이며 공통 모듈과 후속 스테이지는 제안 단계다.

```text
Santa-Little-Mission/
├── frontend/
│   ├── public/assets/
│   │   ├── images/                   # 타이틀, 로비, 스테이지 배경
│   │   ├── sprites/                  # 산타, 썰매, 선물 등 투명 이미지
│   │   ├── sounds/                   # 배경음, 버튼음, 성공·실패 효과음
│   │   └── fonts/                    # 픽셀 폰트
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx                   # 화면 전환과 게임 진행
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── PixelButton.jsx   # 시작, 재시도, 다음 단계 버튼
│   │   │   │   ├── Modal.jsx         # 공통 대화상자와 키보드 포커스
│   │   │   │   └── SoundToggle.jsx   # 음소거 전환
│   │   │   └── game/
│   │   │       ├── GameHUD.jsx       # 스테이지명, 남은 시간, 목표 진행도
│   │   │       ├── ControlHint.jsx   # 스테이지별 조작 안내
│   │   │       ├── StageIntro.jsx    # 목표 설명과 시작 버튼
│   │   │       ├── PauseModal.jsx    # 계속하기, 로비로 이동
│   │   │       └── ResultModal.jsx   # 한 판의 결과와 재시도
│   │   ├── pages/
│   │   │   ├── TitlePage.jsx
│   │   │   ├── LobbyPage.jsx         # 스토리·아케이드 선택
│   │   │   ├── GamePage.jsx          # 현재 게임과 공통 UI 조합
│   │   │   ├── ResultPage.jsx        # 전체 플레이 결과
│   │   │   └── LeaderboardPage.jsx
│   │   ├── games/
│   │   │   ├── stages.js             # 스테이지 순서, 이름, 컴포넌트 연결
│   │   │   ├── gift_stack/
│   │   │   │   └── gift_stack.jsx    # STAGE 01 선물 쌓기
│   │   │   ├── sack_carry/
│   │   │   │   └── sack_carry.jsx    # STAGE 02
│   │   │   └── gift_delivery/
│   │   │       └── gift_delivery.jsx # STAGE 03
│   │   ├── hooks/
│   │   │   ├── useCountdown.js       # 남은 시간, 일시정지, 재시작
│   │   │   ├── useCanvasResize.js    # 화면 배율, 중앙 정렬, 픽셀 선명도
│   │   │   ├── useGameLoop.js        # 프레임 실행과 취소
│   │   │   └── useSound.js           # 음량 설정에 따른 재생과 정리
│   │   ├── utils/
│   │   │   ├── loadImages.js         # 이미지 로드 완료와 실패 처리
│   │   │   └── drawSprite.js         # 위치, 크기, 회전각에 따라 그리기
│   │   ├── services/
│   │   │   ├── apiClient.js          # 공통 요청과 오류 처리
│   │   │   ├── guests.js
│   │   │   ├── story.js
│   │   │   ├── games.js
│   │   │   ├── arcade.js
│   │   │   └── leaderboard.js
│   │   ├── stores/
│   │   │   ├── sessionStore.js       # 게스트와 현재 플레이 세션
│   │   │   ├── progressStore.js      # 모드, 현재 단계, 누적 결과
│   │   │   └── settingsStore.js      # 음량, 음소거 등 사용자 설정
│   │   └── styles/
│   │       ├── global.css            # 기본 스타일과 폰트
│   │       ├── theme.css             # 색상, 간격, 픽셀 테두리
│   │       └── game.css              # 캔버스, HUD, 오버레이 배치
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/v1/
│   │   │   ├── guests.py             # API-01
│   │   │   ├── story.py              # API-02, 03, 07
│   │   │   ├── games.py              # API-04
│   │   │   ├── arcade.py             # API-05, 06
│   │   │   └── leaderboard.py        # API-08
│   │   ├── core/                     # 환경 설정과 오류 처리
│   │   ├── models/                   # DB 모델
│   │   ├── schemas/                  # 요청·응답 형식
│   │   ├── services/                 # 비즈니스 로직
│   │   ├── repositories/             # 조회와 저장
│   │   └── db/                       # DB 연결과 세션
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   └── README.md
├── docs/
│   ├── api/
│   ├── planning/
│   └── architecture/
│       └── directory-structure.md
├── .gitignore
└── README.md
```

## 스테이지 통합 시 역할 분담

- **게임별 규칙**은 각 게임 파일에 둔다. 선물 생성, 썰매 충돌, 정착 여부와 최대 층수 판정은 `gift_stack.jsx`가 맡는다. 물리 객체와 매 프레임 바뀌는 좌표도 게임 내부에서 관리한다.
- **공통 UI**는 게임이 계산한 값을 표시한다. 예를 들어 `GameHUD`에 현재값 2, 목표값 5, 단위 ‘층’을 전달하면 ‘2/5층’으로 표시한다. 다른 게임에서는 단위와 목표를 바꿀 수 있다.
- **시간 관리**는 한 곳에서 맡는다. `GamePage`에서 `useCountdown`을 사용하게 되면 게임 내부 타이머를 제거한다. 일시정지 중에는 시간, 물리 연산, 투하 입력을 함께 멈춘다.
- **화면 전환**은 `GamePage`가 게임의 성공·실패 콜백을 받아 처리한다. 다음 스테이지가 등록된 경우에만 다음 단계 버튼을 표시한다.

첫 공통화 대상으로 현재 화면에 있는 `GameHUD`, `ControlHint`, `ResultModal`을 추천한다. 두 번째 게임을 구현하면서 실제로 겹치는 캔버스 처리와 게임 루프를 순차적으로 분리한다.
