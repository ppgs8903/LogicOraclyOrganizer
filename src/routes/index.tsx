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
        <div className="hero-media">
          <img src="/LogicOraclyOrganizer/assets/stitch/image_1.webp" alt="黄铜浑天仪与星盘" />
        </div>
        <div className="hero-inner">
          <span className="hero-badge mono">Xuanzhi Astrolabe · 东方历法与现代时空工具</span>
          <h1>以天文历法为尺，<br />重构东方时空美学</h1>
          <p>玄知国学专注八字排盘与个人节律探索：严守节气交节与真太阳时差，四柱、十神、喜用、大运流年全部本地计算，让每一次查阅都清晰、从容、有据可循。</p>
          <div className="hero-cta">
            <a className="btn primary" href="/LogicOraclyOrganizer/console.html">进入 PC 控制台 →</a>
            <a className="btn" href="https://apps.apple.com/app/id6796499456">iOS 下载</a>
          </div>
        </div>
        <div className="hero-tabs">
          <span className="on">01 · 品牌愿景</span>
          <span>02 · 天文历算精度</span>
          <span>03 · 案头器物体验</span>
          <span style={{ marginLeft: 'auto' }}>今年生肖 · {zodiac[1]} · {zodiac[2]}</span>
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

      <section className="section panel">
        <div className="about-grid">
          <div>
            <p className="mono">About Xuanzhi</p>
            <h2 style={{ fontSize: 30, margin: '10px 0 12px' }}>为什么打造「玄知国学」</h2>
            <p style={{ color: 'var(--muted)', margin: 0 }}>
              市面上的命理软件往往界面杂乱、广告频出，或是只给结论不讲依据。我们用现代数字产品的设计标准，
              重新梳理这套延续千年的时间符号系统——让文化研习回归理性、清雅与透明。
            </p>
          </div>
          <div className="mini-grid">
            {[
              ['◷', '天文历算', '严守节气交节与真太阳时差，拒绝近似估算。'],
              ['☰', '逻辑透明', '每一条判定均附带口径出处与校验条件。'],
              ['⚿', '隐私至上', '生辰档案本地存储，不售卖、不打扰。'],
            ].map(([icon, title, body]) => (
              <article className="mini" key={title}><i>{icon}</i><h3>{title}</h3><p>{body}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <p className="mono">Product Highlights</p>
          <h2>三大核心能力，专为清晰推演而设</h2>
          <p>从底层天文计算到表层视觉呈现，每一处细节都围绕「直观、准确、可验证」打磨。</p>
        </div>
        <div className="grid">
          {[
            ['image_4', '可视化星盘', '星象历法与关系图谱', '将抽象的干支生克、合冲刑害转化为清晰的环形星盘与矢量连线，无需死记硬背也能一眼看懂结构关系。', '十二地支 · 动态关联'],
            ['image_5', '天文校准', '真太阳时与精密节气', '支持出生地经度校准，自动修正真太阳时差，精准判定早晚子时与节气交接边界。', '天文算法 · 精确到分'],
            ['image_6', '节律洞察', '流年节律与双人合参', '串联长期大运趋势与流年月度变化，同时提供理性客观的双人能量互补分析。', '岁运推演 · 互补对照'],
          ].map(([img, tag, title, body, foot]) => (
            <article className="card" key={title}>
              <img className="cover" src={`/LogicOraclyOrganizer/assets/stitch/${img}.webp`} alt={title} loading="lazy" />
              <div className="card-body">
                <span className="tag">{tag}</span>
                <h3>{title}</h3><p>{body}</p>
                <div className="card-foot">{foot}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <p className="mono">Designed For Every Stage</p>
          <h2>无论初探或深研，皆可从容上手</h2>
        </div>
        <div className="grid4">
          {[
            ['01 · 个人自查', '日常节律参考', '随时查阅每日、每月干支气场变化，作为生活与工作节奏的温和提醒。'],
            ['02 · 文化研习', '体系对照工具', '内置流派规则对照与术语词典，让经典命理典籍的查阅与验证更高效。'],
            ['03 · 咨询交付', '专业辅助呈现', '用清晰直观的图形界面辅助沟通，让专业分析过程透明可信。'],
            ['04 · 多端漫游', 'PC 与 iOS 同步', '桌面端深度研究与手机端随身记录，档案只存本机。'],
          ].map(([kicker, title, body]) => (
            <article className="card stage-card" key={title}>
              <p className="mono">{kicker}</p><h3 style={{ margin: '10px 0 8px' }}>{title}</h3><p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section panel download-banner">
        <div>
          <p className="mono">All-Platform Access</p>
          <h2>全平台免费开放，即刻下载体验</h2>
          <p>当前核心排盘功能免费开放使用，无订阅、无广告弹窗打扰。iOS 审核通过上架后可下载。</p>
          <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a className="btn primary" href="https://apps.apple.com/app/id6796499456">App Store 下载</a>
            <Link className="btn" to="/daily">今日运势</Link>
            <Link className="btn" to="/draw">每日一签</Link>
          </p>
          <p className="ios-url">https://apps.apple.com/app/id6796499456</p>
        </div>
        <img src="/LogicOraclyOrganizer/assets/ios-poster.png" alt="玄知国学 iOS 下载海报" />
      </section>
    </main>
  );
}
