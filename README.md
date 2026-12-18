[전체 디렉터리 구조 초안과 공통 컴포넌트 설계](docs/architecture/directory-structure.md)

# 프로젝트 생성 및 물리 엔진 설치
1. 프로젝트 폴더 생성 및 이용 <br>
`npm create vite@latest santas-little-mission -- --template react` <br>
`cd santas-little-mission`

2. 필수 패키지 및 Matter.js 설치 <br>
`npm install`<br>
`npm install matter-js`

3. 개발 서버 실행 확인 <br>
`npm run dev`

# 리액트 기반의 2D 물리 엔진 라이브러리
Matter.js
- 무게 중심 자동 계산 : 상자가 모서리에 걸쳐 떨어질 때 회전력이 발생해, 아래쪽 상자를 밀어내며 함께 무너지는 물리 연산을 엔진이 알아서 처리.
- 마찰력과 탄성 조절 : 상자끼리 부딪힐 때 살짝 튕기거나 미끄러지는 정도(Friction, Restitution)를 세밀하게 조정해 묵직한 선물 상자 느낌을 낼 수 있음.
2D 픽셀 아트 감성을 해치지 않는 구현 팁
- 물리와 렌더링의 분리 : 연산은 Matter.js가 보이지 않는 사각형(Hitbox)으로 정확히 수행하고, 화면에는 그 좌표와 회전 각도(angle)를 받아와 HTML5 `<canvas>`에 고밀도 픽셀 아트 스프라이트로 그려주면 깔끔하게 어우러짐.
- 정착(Sleeping) 처리로 난이도 조절 : 물리 엔진을 그대로 쓰면 쌓아 올린 탑이 미세하게 계속 흔들려 게임이 너무 어려워질 수 있음. 일정 시간 안착한 하단 상자들은 일시적으로 고정(Static) 처리했다가, 새로 떨어진 상자가 임계치 이상으로 모서리를 때릴 때만 다시 물리 연산을 깨우는(Wake up) 방식을 쓰면 플레이 감각이 훨씬 쾌적해짐.
- 타격감 연출 : 상자가 부딪히거나 떨어질 때 미세한 화면 흔들림(Camera Shake), 먼지/반짝임 파티클, 리본이 풀리는 듯한 효과음을 곁들이면 2D에서도 입체적인 생동감이 배가 됨.

# 픽셀 아트 전용 `<canvas>` 스타일 설정
src/index.css 파일에 `canvas.pixel-canvas` 코드를 추가

# 물리 엔진(Matter.js)과 캔버스 루프 연결   
`src/games/gift_stack/gift_stack.jsx` 파일을 생성하고 기본 뼈대를 작성
React의 상태(useState)로 매 프레임 좌표를 업데이트하면 성능이 저하되므로, useRef와 requestAnimationFrame을 사용해 물리 연산과 픽셀 그리기를 분리.
