import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';

const TIME_LIMIT = 30;

//선물이 쌓인 높이를 계산해서 숫자로 반환
function getStackHeight(bodies, sleigh) {
  const gifts = bodies
    .filter(body => body.label === 'gift' && body.isSleeping)
    .sort((a, b) => b.position.y - a.position.y);
  const levels = new Map([[sleigh, 0]]);
  let highest = 0;

  // 아래부터 계산하고, 여러 선물에 걸쳐 있으면 가장 높은 받침만 사용한다.
  for (const gift of gifts) {
    let level = 0;
    for (const [support, height] of levels) {
      if (support.position.y <= gift.position.y) continue;
      const contact = Matter.Collision.collides(gift, support);
      if (contact && Math.abs(contact.normal.y) > Math.abs(contact.normal.x)) {
        level = Math.max(level, height + 1);
      }
    }
    if (level > 0) levels.set(gift, level);
    highest = Math.max(highest, level);
  }
  return highest;
}

//게임 전체를 관리하는 React 컴포넌트
const GiftStackGame = ({ targetCount = 5, onStageClear, onGameOver }) => {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(TIME_LIMIT);
  const [status, setStatus] = useState('playing');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    // 물리 좌표는 유지하고 실제 플레이 영역만 화면 중앙에 맞춘다.
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      const scale = Math.min(canvas.width / 560, canvas.height / 600);
      ctx.setTransform(scale, 0, 0, scale,
        canvas.width / 2 - 400 * scale, canvas.height / 2 - 300 * scale);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // ==========================================
    // [추가] 1. 픽셀 아트 이미지 미리 로드 (Preload)
    // ==========================================
    const loadImage = (src) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const sprites = {
      sleigh: loadImage('/assets/sleigh.png'),
      santa: loadImage('/assets/santa.png'),
      gifts: [
        loadImage('/assets/gift_1.png'),
        loadImage('/assets/gift_2.png'),
        loadImage('/assets/gift_3.png'),
        loadImage('/assets/gift_4.png'),
      ],
    };

    // 2. 물리 엔진 생성
    const engine = Matter.Engine.create({
      enableSleeping: true,
    });
    const world = engine.world;

    // 3. 썰매 바닥(고정 강체) 생성 (물리 판정 크기: 가로 220, 세로 30)
    const sleighBase = Matter.Bodies.rectangle(400, 530, 220, 30, {
      isStatic: true,
      friction: 0.9,
      label: 'sleigh',
    });
    Matter.World.add(world, sleighBase);

    // 게임 진행 변수
    const fallbackColors = ['#e63946', '#2a9d8f', '#e9c46a', '#457b9d'];
    let dropperX = 400;
    let dropperDir = 1;
    const dropperSpeed = 4;
    let nextGiftIndex = 0; // 다음 떨어질 선물 이미지 번호 (0~3)
    const deadline = performance.now() + TIME_LIMIT * 1000;
    let isGameEnded = false;
    let canDrop = true;

    // 4. 선물 상자 생성 함수 (물리 크기: 가로 60, 세로 50)
    const spawnGiftBox = (xPosition, giftIndex) => {
      const box = Matter.Bodies.rectangle(xPosition, 80, 60, 50, {
        restitution: 0.05,
        friction: 0.85,
        density: 0.002,
        sleepThreshold: 30,
        label: 'gift',
      });
      box.giftIndex = giftIndex; // 상자마다 어떤 이미지를 그릴지 저장
      Matter.World.add(world, box);
    };

    // 5. 스페이스바 입력 이벤트
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (isGameEnded || !canDrop || performance.now() >= deadline) return;

        spawnGiftBox(dropperX, nextGiftIndex);

        // 다음 선물 상자 번호 랜덤 선택 (0 ~ 3)
        nextGiftIndex = Math.floor(Math.random() * sprites.gifts.length);
        canDrop = false;
        setTimeout(() => {
          canDrop = true;
        }, 400);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // 6. 메인 게임 루프
    let animationFrameId;
    const renderLoop = () => {
      if (!isGameEnded) {
        const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
        setSecondsLeft(remaining);
        if (remaining === 0) {
          isGameEnded = true;
          setStatus('timeout');
          onGameOver?.();
        }
      }
      if (!isGameEnded) Matter.Engine.update(engine, 1000 / 60);

      // 화면 초기화
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      // 썰매 왼쪽 옆에 서 있는 산타 그리기 (위치 및 크기는 이미지에 맞게 조절)
      if (sprites.santa.complete && sprites.santa.naturalWidth > 0) {
        ctx.drawImage(sprites.santa, 100, 354, 130, 210);
      }

      // 상단 좌우 왕복 가이드 이동 및 대기 상자 그리기
      if (!isGameEnded) {
        dropperX += dropperSpeed * dropperDir;
        if (dropperX > 620) {
          dropperX = 620;
          dropperDir = -1;
        } else if (dropperX < 180) {
          dropperX = 180;
          dropperDir = 1;
        }

        // 떨어뜨릴 위치 점선 가이드
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(dropperX, 110);
        ctx.lineTo(dropperX, 515);
        ctx.stroke();
        ctx.restore();

        // 상단 대기 중인 선물 상자 미리보기
        if (canDrop) {
          drawGiftBox(ctx, dropperX, 80, 0, nextGiftIndex);
        }
      }

      // 월드 내 물리 객체(썰매 + 선물 상자) 그리기
      const bodies = Matter.Composite.allBodies(world);

      bodies.forEach((body) => {
        if (body.label === 'sleigh') {
          ctx.save();
          ctx.translate(body.position.x, body.position.y);

          // ==========================================
          // [수정] 3. 썰매 스프라이트 이미지 적용
          // ==========================================
          if (sprites.sleigh.complete && sprites.sleigh.naturalWidth > 0) {
            // 물리 판정(220x30)보다 썰매 날/등받이 그림이 조금 더 크므로 시각적 여백을 줘서 그림
            ctx.drawImage(sprites.sleigh, -145, -68, 290, 97);
          } else {
            // 이미지가 아직 없을 때 임시 도형
            ctx.fillStyle = '#c1121f';
            ctx.fillRect(-110, -15, 220, 30);
          }
          ctx.restore();
        } else if (body.label === 'gift') {
          drawGiftBox(ctx, body.position.x, body.position.y, body.angle, body.giftIndex);

          if (body.position.y > 610) {
            Matter.World.remove(world, body);
          }
        }
      });

      // 승패 판정
      if (!isGameEnded) {
        const height = getStackHeight(bodies, sleighBase);
        setScore(height);
        if (height >= targetCount) {
          isGameEnded = true;
          setStatus('clear');
          if (onStageClear) onStageClear();
        }
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    // ==========================================
    // [수정] 4. 선물 상자 스프라이트 이미지 그리기 함수
    // ==========================================
    function drawGiftBox(context, x, y, angle, giftIndex) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);

      const giftImg = sprites.gifts[giftIndex];

      if (giftImg && giftImg.complete && giftImg.naturalWidth > 0) {
        // PNG의 투명 여백을 감안해 상자 바닥을 충돌면에 맞춘다.
        context.drawImage(giftImg, -41, -38, 82, 70);
      } else {
        // 이미지가 아직 폴더에 없을 때 임시 도형 표시
        context.fillStyle = fallbackColors[giftIndex % fallbackColors.length];
        context.fillRect(-30, -25, 60, 50);
        context.strokeStyle = '#1d1e2c';
        context.lineWidth = 2;
        context.strokeRect(-30, -25, 60, 50);
        context.fillStyle = '#ffb703';
        context.fillRect(-5, -25, 10, 50);
        context.fillRect(-30, -5, 60, 10);
      }

      context.restore();
    }

    renderLoop();

    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationFrameId);
      Matter.Engine.clear(engine);
    };
  }, [targetCount, onStageClear, onGameOver]);

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '20px',
          color: '#fff',
          fontFamily: 'monospace',
          fontSize: '18px',
          textShadow: '2px 2px 0px #000', // 밝은 배경에서도 글씨가 잘 보이도록 그림자 추가
          zIndex: 10,
        }}
      >
        <div>남은 시간 {secondsLeft}초 · 높이 {score}/{targetCount}층</div>
        <div style={{ fontSize: '13px', color: '#e9ecef', marginTop: '4px' }}>
          [SPACE] 키를 눌러 선물을 떨어뜨리세요
        </div>
      </div>

      {status !== 'playing' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(11, 19, 43, 0.75)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontFamily: 'monospace',
            zIndex: 20,
          }}
        >
          <h2>{status === 'clear' ? 'STAGE 01 CLEAR!' : '시간 종료!'}</h2>
          <p>선물 탑 {score}층 · 목표 {targetCount}층</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: '12px',
              padding: '8px 16px',
              fontSize: '16px',
              cursor: 'pointer',
            }}
          >
            다시 하기
          </button>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="pixel-canvas"
      />
    </div>
  );
};

export default GiftStackGame;
