import { createFileRoute, Link } from '@tanstack/react-router';

export const Route = createFileRoute('/')({ component: Home });

const ZODIACS = [
  ['rat', '鼠', '子'], ['ox', '牛', '丑'], ['tiger', '虎', '寅'], ['rabbit', '兔', '卯'],
  ['dragon', '龙', '辰'], ['snake', '蛇', '巳'], ['horse', '马', '午'], ['goat', '羊', '未'],
  ['monkey', '猴', '申'], ['rooster', '鸡', '酉'], ['dog', '狗', '戌'], ['pig', '猪', '亥'],
] as const;

function currentZodiac() {
  const now = new Date();
  const year = now.getMonth() === 0 || (now.getMonth() === 1 && now.getDate() < 4)
    ? now.getFullYear() - 1 : now.getFullYear();
  return ZODIACS[((year - 4) % 12 + 12) % 12];
}

function Home() {
  const zodiac = currentZodiac();
  return (
    <main className="page">
      <section className="hero">
        <div className="hero-inner">
          <div>
            <p className="mono">八字排盘 · 真太阳时校准</p>
            <h1>先看命盘<br />再读<em>格局</em></h1>
            <p>四柱、十神、喜用、大运流年，全部本地计算，不收集数据。PC 控制台宽屏排盘，iOS 随身查看。</p>
            <div className="hero-cta">
              <a className="btn primary" href="/LogicOraclyOrganizer/console.html">进入 PC 控制台</a>
              <Link className="btn" to="/draw">每日一签</Link>
              <a className="btn" href="https://apps.apple.com/app/id6796499456">iOS 下载</a>
            </div>
            <div className="hero-stats">
              <span><b>12</b>生肖舞台</span>
              <span><b>4</b>柱 · 十神</span>
              <span><b>0</b>数据收集</span>
            </div>
          </div>
          <div className="zodiac-stage" aria-label={`今年生肖${zodiac[1]}`}>
            <img className="stage-mountains" src="/LogicOraclyOrganizer/assets/zodiac/mountains.webp" alt="" />
            <div className="stage-glow" /><div className="stage-ring" />
            <img className="stage-animal" src={`/LogicOraclyOrganizer/assets/zodiac/${zodiac[0]}.webp`} alt={`今年生肖${zodiac[1]}`} />
            <img className="stage-cloud" src="/LogicOraclyOrganizer/assets/zodiac/cloud.webp" alt="" />
            <div className="stage-caption"><b>{zodiac[1]} · {zodiac[2]}</b><span>今年生肖 · 立春换年</span></div>
          </div>
        </div>
      </section>

      <div className="zodiac-strip" aria-label="十二生肖">
        {ZODIACS.map(([key, label, branch]) => (
          <figure key={key} className={key === zodiac[0] ? 'current' : undefined}>
            <img src={`/LogicOraclyOrganizer/assets/zodiac/${key}.webp`} alt={`属${label}`} loading="lazy" />
            <figcaption>{label} · {branch}{key === zodiac[0] ? ' · 今年' : ''}</figcaption>
          </figure>
        ))}
      </div>

      <section className="section">
        <div className="section-head"><h2>核心功能</h2><span className="mono">FEATURES</span></div>
        <div className="grid">
          {[
            ['八字排盘', '公历/农历、四柱反推、真太阳时与夏令时校准。'],
            ['大运流年', '起运年龄、十步大运、流年流月规则模型分。'],
            ['双人合盘', '五行互补、日主关系、六合三合与冲刑明细。'],
            ['今日运势', '日课干支、宜忌参考，结合命盘更准。'],
            ['每日一签', '静心一念翻牌揭晓，当日固定一签。'],
            ['全部本地', '无账号、无追踪、无数据收集，档案只存本机。'],
          ].map(([title, body]) => (
            <article className="card" key={title}><h3>{title}</h3><p>{body}</p></article>
          ))}
        </div>
      </section>

      <section className="download-banner">
        <div>
          <p className="mono">iOS 版</p>
          <h2>扫码下载玄知国学</h2>
          <p>审核通过上架后可下载。</p>
          <p><a className="btn primary" href="https://apps.apple.com/app/id6796499456">App Store 打开</a></p>
          <p className="ios-url">https://apps.apple.com/app/id6796499456</p>
        </div>
        <img src="/LogicOraclyOrganizer/assets/ios-poster.png" alt="玄知国学 iOS 下载海报" />
      </section>
    </main>
  );
}
