import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

export const Route = createFileRoute('/')({ component: Home });

const ZODIACS = [
  ['rat', '鼠'], ['ox', '牛'], ['tiger', '虎'], ['rabbit', '兔'], ['dragon', '龙'], ['snake', '蛇'],
  ['horse', '马'], ['goat', '羊'], ['monkey', '猴'], ['rooster', '鸡'], ['dog', '狗'], ['pig', '猪'],
] as const;

function currentZodiac() {
  const now = new Date();
  const year = now.getMonth() === 0 || (now.getMonth() === 1 && now.getDate() < 4)
    ? now.getFullYear() - 1 : now.getFullYear();
  return ZODIACS[((year - 4) % 12 + 12) % 12];
}

function Home() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const zodiac = currentZodiac();
  const slides = 3;

  const go = (next: number) => {
    const target = ((next % slides) + slides) % slides;
    setIndex(target);
    trackRef.current?.scrollTo({ left: target * trackRef.current.clientWidth, behavior: 'smooth' });
  };

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => go(index + 1), 6000);
    return () => clearInterval(timer);
  });

  return (
    <main className="page">
      <section className="hero-carousel" aria-roledescription="carousel" aria-label="玄知国学首屏">
        <div className="hero-track" ref={trackRef}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          <article className="hero-slide" aria-hidden={index !== 0}>
            <div>
              <p className="mono">八字排盘 · 真太阳时校准</p>
              <h1>先看命盘<br />再读格局</h1>
              <p>四柱、十神、喜用、大运流年，全部本地计算，不收集数据。PC 控制台宽屏排盘，iOS 随身查看。</p>
              <p>
                <a className="btn primary" href="/LogicOraclyOrganizer/console.html">进入 PC 控制台</a>{' '}
                <a className="btn" href="https://apps.apple.com/app/id6796499456">iOS 下载</a>
              </p>
            </div>
            <div className="zodiac-stage">
              <img className="stage-mountains" src="/LogicOraclyOrganizer/assets/zodiac/mountains.webp" alt="" />
              <div className="stage-glow" /><div className="stage-ring" />
              <img className="stage-animal" src={`/LogicOraclyOrganizer/assets/zodiac/${zodiac[0]}.webp`} alt={`今年生肖${zodiac[1]}`} />
              <img className="stage-cloud" src="/LogicOraclyOrganizer/assets/zodiac/cloud.webp" alt="" />
              <div className="stage-caption"><b>{zodiac[1]}</b><span>今年生肖 · 立春换年</span></div>
            </div>
          </article>

          <article className="hero-slide" aria-hidden={index !== 1}>
            <div>
              <p className="mono">PC 控制台 · shadcn</p>
              <h2>桌面宽屏<br />排盘工作台</h2>
              <p>左侧生辰参数，右侧命盘、五行、大运表；运势、合盘、生肖、设置一屏切换。</p>
              <p><a className="btn primary" href="/LogicOraclyOrganizer/console.html">打开控制台</a></p>
            </div>
            <div className="card"><h2>为什么准</h2><p>立春换年、子时规则、真太阳时经度校准、历史夏令时扣除，排盘口径全部写明。</p></div>
          </article>

          <article className="hero-slide" aria-hidden={index !== 2}>
            <div>
              <p className="mono">iOS 版</p>
              <h2>扫码下载<br />玄知国学</h2>
              <p>审核通过上架后可下载。地址：apps.apple.com/app/id6796499456</p>
              <p><a className="btn primary" href="https://apps.apple.com/app/id6796499456">App Store 打开</a></p>
            </div>
            <div className="card ios-card">
              <img src="/LogicOraclyOrganizer/assets/ios-poster.png" alt="玄知国学 iOS 下载海报" />
              <div><h2>iOS 下载海报</h2><p className="ios-url">https://apps.apple.com/app/id6796499456</p></div>
            </div>
          </article>
        </div>

        <div className="carousel-controls">
          <button className="carousel-btn" aria-label="上一张" onClick={() => { setPaused(true); go(index - 1); }}>‹</button>
          {[0, 1, 2].map((i) => (
            <button key={i} className="carousel-dot" aria-label={`第 ${i + 1} 张`} aria-current={index === i}
              onClick={() => { setPaused(true); go(i); }}><i /></button>
          ))}
          <button className="carousel-btn" aria-label="下一张" onClick={() => { setPaused(true); go(index + 1); }}>›</button>
          <button className="carousel-btn" aria-label={paused ? '播放自动轮播' : '暂停自动轮播'}
            onClick={() => setPaused(!paused)}>{paused ? '▶' : '❚❚'}</button>
        </div>
        <p aria-live="polite" className="mono" style={{ textAlign: 'center', color: 'var(--muted)' }}>第 {index + 1} / {slides} 张</p>
      </section>

      <section>
        <h2>核心功能</h2>
        <div className="grid">
          {[
            ['八字排盘', '公历/农历、四柱反推、真太阳时与夏令时校准。'],
            ['大运流年', '起运年龄、十步大运、流年流月规则模型分。'],
            ['双人合盘', '五行互补、日主关系、六合三合与冲刑明细。'],
            ['十二生肖', '默认当前年份生肖，祥云山水舞台卡。'],
            ['全部本地', '无账号、无追踪、无数据收集，档案只存本机。'],
            ['广告位预留', '三处固定广告位，上线前同步隐私与申报。'],
          ].map(([title, body]) => (
            <article className="card" key={title}><h3>{title}</h3><p>{body}</p></article>
          ))}
        </div>
      </section>
    </main>
  );
}
