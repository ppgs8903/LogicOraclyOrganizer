import { useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({ component: Home });

const SLIDES = [
  { tab: '01 · 品牌愿景', img: 'image_1', kicker: 'Xuanzhi Astrolabe · 东方历法与现代时空工具',
    title: '以天文历法为尺，重构东方时空美学',
    body: '玄知国学专注八字排盘与个人节律探索：严守节气交节与真太阳时差，四柱、十神、喜用、大运流年全部本地计算，让每一次查阅都清晰、从容、有据可循。' },
  { tab: '02 · 天文历算精度', img: 'image_2', kicker: 'Solar Precision · 经度真太阳时校准',
    title: '每一刻天时，都值得精确到经度',
    body: '告别粗略的北京时间换算。按出生地经度校准真太阳时，精准锚定二十四节气交节时刻，让历法推演建立在真实天体运行之上。' },
  { tab: '03 · 案头器物体验', img: 'image_3', kicker: 'Clarity & Calm · 克制、通透、无广告打扰',
    title: '把传统历书，做成陪伴日常的案头器物',
    body: '没有浮夸的营销弹窗，也没有晦涩难懂的黑盒结论。玄知国学以清朗的排版与温和的交互，陪你在岁时流转中观察自我、规划节奏。' },
];

const PLATFORMS = {
  ios: { label: 'iOS', version: 'v1.0.0 · 2026.12', req: 'iOS 16.0+ / iPadOS 16.0+',
    title: '玄知国学 · iPhone & iPad 版', desc: '随身携带的清雅历书，支持八字排盘、大运流年与深色护眼阅读。',
    features: ['本地计算，不收集数据', '真太阳时经度校准', '大运流年与双人合盘', '无账号、无广告、无追踪'],
    action: '前往 App Store 下载', href: 'https://apps.apple.com/app/id6796499456', meta: '审核通过上架后可下载' },
  web: { label: '网页端', version: 'v1.0.0 · 在线版', req: 'Chrome / Safari / Edge / Firefox',
    title: '玄知国学 · PC 控制台', desc: '无需安装，打开浏览器即可宽屏排盘，查看星盘、四柱与大运。',
    features: ['即开即用，免安装', '与 App 同一计算引擎', '档案只保存在本机浏览器', '键盘导航友好'],
    action: '进入 PC 控制台', href: '/LogicOraclyOrganizer/console.html', meta: '免费开放 · 本地计算' },
} as const;

function Header() {
  return (
    <header className="header"><div className="wrap header-in">
      <a className="brand" href="/LogicOraclyOrganizer/">玄知<span>/</span>国学</a>
      <nav className="nav">
        <a href="#about">品牌理念</a><a href="#highlights">核心特色</a>
        <a href="#download">全端获取</a><a href="/LogicOraclyOrganizer/faq.html">常见问题</a>
        <a href="/LogicOraclyOrganizer/console.html">PC 控制台</a>
      </nav>
      <a className="btn primary" href="https://apps.apple.com/app/id6796499456">立即下载</a>
    </div></header>
  );
}

function Home() {
  const [slide, setSlide] = useState(0);
  const [platform, setPlatform] = useState<keyof typeof PLATFORMS>('ios');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 6500);
    return () => window.clearInterval(id);
  }, []);
  const s = SLIDES[slide];
  const p = PLATFORMS[platform];
  return (
    <>
      <Header />
      <main className="wrap">
        <section className="panel hero">
          <img className="bg" src={`/LogicOraclyOrganizer/assets/stitch/${s.img}.webp`} alt="" />
          <div className="shade" />
          <div className="hero-in">
            <span className="badge mono">{s.kicker}</span>
            <h1>{s.title}</h1><p>{s.body}</p>
            <div className="cta">
              <a className="btn primary" href="/LogicOraclyOrganizer/console.html">进入 PC 控制台 →</a>
              <a className="btn" href="#about">探索品牌理念</a>
            </div>
          </div>
          <div className="hero-tabs" role="tablist" aria-label="品牌轮播">
            {SLIDES.map((item, i) => (
              <button key={item.tab} role="tab" aria-selected={i === slide}
                className={i === slide ? 'on' : ''} onClick={() => setSlide(i)}>{item.tab}</button>
            ))}
          </div>
        </section>

        <section className="section panel about" id="about">
          <div>
            <p className="mono">About Xuanzhi</p>
            <h2>为什么打造「玄知 · 国学」</h2>
            <p className="sub">市面上的命理软件往往界面杂乱、广告频出，或是只给结论不讲依据。我们用现代数字产品的设计标准，重新梳理这套延续千年的时间符号系统——让文化研习回归理性、清雅与透明。</p>
          </div>
          <div className="grid3">
            {[['◷', '天文历算', '严守节气交节与真太阳时差，拒绝近似估算。'],
              ['☰', '逻辑透明', '每一条判定均标注口径与校验条件。'],
              ['⚿', '隐私至上', '生辰档案只存本机，不售卖、不打扰。']].map(([icon, title, body]) => (
              <article className="mini" key={title}><i>{icon}</i><h3>{title}</h3><p>{body}</p></article>
            ))}
          </div>
        </section>

        <section className="section" id="highlights">
          <p className="mono">Product Highlights</p>
          <h2>三大核心能力，专为清晰推演而设</h2>
          <p className="sub">从底层天文计算到表层视觉呈现，每一处细节都围绕「直观、准确、可验证」打磨。</p>
          <div className="grid3">
            {[['image_4', '可视化星盘', '星象历法与关系图谱', '将抽象的干支生克、合冲刑害转化为清晰的环形星盘与矢量连线，一眼看懂结构关系。', '十二地支 · 动态关联'],
              ['image_5', '天文校准', '真太阳时与精密节气', '按出生地经度修正真太阳时差，精准判定早晚子时与节气交接边界。', '天文算法 · 精确到分'],
              ['image_6', '节律洞察', '流年节律与双人合参', '串联长期大运趋势与流年月度变化，同时提供理性客观的双人能量互补分析。', '岁运推演 · 互补对照']].map(([img, tag, title, body, foot]) => (
              <article className="panel card" key={title}>
                <img className="cover" src={`/LogicOraclyOrganizer/assets/stitch/${img}.webp`} alt={title} loading="lazy" />
                <div className="card-body"><span className="tag">{tag}</span><h3>{title}</h3><p>{body}</p>
                <div className="card-foot">{foot}</div></div>
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <p className="mono">Designed For Every Stage</p>
          <h2>无论初探或深研，皆可从容上手</h2>
          <div className="grid4">
            {[['01 · 个人自查', '日常节律参考', '随时查阅每日、每月干支气场变化，作为生活与工作节奏的温和提醒。'],
              ['02 · 文化研习', '体系对照工具', '规则判定口径透明标注，让经典命理典籍的查阅与验证更高效。'],
              ['03 · 咨询交付', '专业辅助呈现', '用清晰直观的图形界面辅助沟通，让专业分析过程透明可信。'],
              ['04 · 多端使用', 'PC 与 iOS 随行', '桌面端深度研究与手机端随身记录，档案只保存在本机。']].map(([k, title, body]) => (
              <article className="panel card stage" key={title}>
                <p className="mono">{k}</p><h3>{title}</h3><p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section panel download" id="download">
          <p className="mono">All-Platform Access</p>
          <h2>全平台免费开放，即刻下载体验</h2>
          <p className="sub">当前全部核心历算功能均免费开放使用，无需订阅，无广告与弹窗打扰。</p>
          <div className="tabs" role="tablist" aria-label="平台">
            {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map((key) => (
              <button key={key} role="tab" aria-selected={key === platform}
                className={key === platform ? 'on' : ''} onClick={() => setPlatform(key)}>{PLATFORMS[key].label}</button>
            ))}
          </div>
          <p className="mono">{p.version} · {p.req}</p>
          <h3 style={{ fontSize: 22, margin: '10px 0' }}>{p.title}</h3>
          <p style={{ color: 'var(--muted)', margin: 0 }}>{p.desc}</p>
          <ul className="checks">{p.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          <div className="cta"><a className="btn primary" href={p.href}>{p.action}</a>
          <span style={{ color: 'var(--muted)', alignSelf: 'center', fontSize: 13 }}>{p.meta}</span></div>
        </section>

        <section className="section" id="faq">
          <p className="mono">FAQ &amp; Support</p>
          <h2>使用与历算常见问题</h2>
          <div className="panel" style={{ padding: '6px 22px' }}>
            {[['目前使用玄知国学需要付费或订阅吗？', '不需要。当前所有核心功能免费开放使用，没有订阅费用或广告打扰。'],
              ['为什么需要校准真太阳时？', '标准北京时间以东经 120° 为准，不同城市实际日照时刻最多相差两小时以上。按出生地经度换算真太阳时，才能准确归属时柱干支。'],
              ['支持哪些设备，数据保存在哪里？', '支持 iOS 与现代浏览器 PC 控制台。无账号系统，命盘档案只保存在本地设备，不上传、不同步。'],
              ['我录入的生辰信息安全吗？', '所有个人档案只保存在你的设备本地，仅用于你本人的历法推演，绝不上传、共享或用于商业推荐。']].map(([q, a], i) => (
              <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
          <p style={{ color: 'var(--muted)' }}>更多问题见 <a href="/LogicOraclyOrganizer/faq.html">完整 FAQ</a>。</p>
        </section>

        <footer className="footer">
          <span>玄知 / 国学 · 天文历法 · 真太阳时 · 东方时空美学</span>
          <nav>
            <a href="/LogicOraclyOrganizer/faq.html">常见问题</a>
            <a href="/LogicOraclyOrganizer/privacy.html">隐私政策</a>
            <a href="/LogicOraclyOrganizer/terms.html">服务条款</a>
            <a href="/LogicOraclyOrganizer/support.html">支持与联系</a>
          </nav>
          <span>© 2026 XUANZHI ASTROLABE · ALL RIGHTS RESERVED</span>
        </footer>
      </main>
    </>
  );
}
