import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

export const Route = createFileRoute('/draw')({ component: Draw });

const SIGNS = [
  ['上上', '云开见月，顺势而为，宜主动推进。'],
  ['上吉', '贵人暗助，先礼后兵，事半功倍。'],
  ['中吉', '稳扎稳打，守成为先，小步快跑。'],
  ['中平', '心平气和，暂缓决断，静观其变。'],
  ['小吉', '小有收获，见好就收，积少成多。'],
  ['宜守', '风急浪高，收帆靠岸，保全为上。'],
];

function Draw() {
  const [flipped, setFlipped] = useState(false);
  const sign = useMemo(() => {
    const now = new Date();
    const seed = now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
    return SIGNS[seed % SIGNS.length];
  }, []);
  return (
    <main className="page" style={{ textAlign: 'center' }}>
      <h1>每日一签</h1>
      <p style={{ color: 'var(--muted)' }}>静心一念，点击翻牌。每日一签，当日固定。</p>
      <div className="flip-scene">
        <button className={`flip-card${flipped ? ' flipped' : ''}`} onClick={() => setFlipped(!flipped)}
          aria-label={flipped ? '签文已揭晓，点击翻回' : '点击翻牌揭晓今日签文'}>
          <span className="flip-face">
            <span className="sign">玄知</span>
            <span>点击翻牌</span>
          </span>
          <span className="flip-face flip-back">
            <span className="sign">{sign[0]}</span>
            <span>{sign[1]}</span>
            <small>仅供传统文化参考</small>
          </span>
        </button>
      </div>
    </main>
  );
}
