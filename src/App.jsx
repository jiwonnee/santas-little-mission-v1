import GiftStackGame from './games/gift_stack/gift_stack.jsx';

function App() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#050814' }}>
      <GiftStackGame
        targetCount={5}
        onStageClear={() => console.log('스테이지 1 클리어!')}
        onGameOver={() => console.log('실패!')}
      />
    </div>
  );
}

export default App;
