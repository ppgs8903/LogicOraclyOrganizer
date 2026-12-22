import { createFileRoute } from '@tanstack/react-router';
import { useMemo } from 'react';

export const Route = createFileRoute('/daily')({ component: Daily });

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const YI = ['整理计划', '拜访长辈', '学习新知', '打扫居所', '签约前复核', '运动出汗', '储蓄规划'];
const JI = ['冲动消费', '熬夜透支', '口舌争执', '高风险投入', '拖延要事', '暴饮暴食'];

function Daily() {
  const today = useMemo(() => {
    const now = new Date();
    const days = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    const gz = STEMS[((days + 9) % 10 + 10) % 10] + BRANCHES[((days + 1) % 12 + 12) % 12];
    return {
      text: `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`,
      gz,
      yi: [YI[days % YI.length], YI[(days + 3) % YI.length]],
      ji: [JI[days % JI.length], JI[(days + 2) % JI.length]],
    };
  }, []);
  return (
    <main className="page">
      <h1>今日运势</h1>
      <div className="card">
        <p className="mono">{today.text}</p>
        <h2>今日干支 · {today.gz}</h2>
        <p>宜：{today.yi.join('、')}</p>
        <p>忌：{today.ji.join('、')}</p>
        <p style={{ color: 'var(--muted)' }}>日课为传统取象参考，结合自己的命盘看更准。</p>
        <p><a className="btn primary" href="/LogicOraclyOrganizer/console.html">去控制台排盘</a></p>
      </div>
    </main>
  );
}
