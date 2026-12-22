import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { computeChart, type BaziInput, type Chart } from '../lib/bazi';
import { computeCompat } from '../lib/compat';

export const Route = createFileRoute('/console')({ component: ConsolePage });

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_EL: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const BR_EL: Record<string, string> = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
const EL_COLOR: Record<string, string> = { 木: '#83d9b2', 火: '#f19681', 土: '#e7bf7e', 金: '#d3d9e5', 水: '#82bbeb' };

function relations(chart: Chart): string[] {
  const bs = chart.pillars.map((p) => p.zhi);
  const out: string[] = [];
  const sets: [string, string[]][] = [
    ['六合', ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未']],
    ['冲', ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']],
    ['害', ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌']],
  ];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    for (const [name, pairs] of sets) {
      if (pairs.includes(bs[i] + bs[j]) || pairs.includes(bs[j] + bs[i])) out.push(`${name} · ${bs[i]}${bs[j]}`);
    }
  }
  for (const [group, el] of [['申子辰', '水'], ['亥卯未', '木'], ['寅午戌', '火'], ['巳酉丑', '金']] as const) {
    const hit = group.split('').filter((b) => bs.includes(b));
    if (hit.length >= 2) out.push(`${hit.length === 3 ? '三合' : '半合'} · ${hit.join('')}（${el}）`);
  }
  return out;
}

function Wheel({ chart }: { chart: Chart }) {
  const active = useMemo(() => {
    const set = new Set(chart.pillars.map((p) => p.zhi));
    const cycle = chart.cycles[chart.currentCycle];
    if (cycle) set.add(cycle.gz[1]);
    const year = chart.liunian.find((y) => y.year === new Date().getFullYear());
    if (year) set.add(year.gz[1]);
    return set;
  }, [chart]);
  const pos = BRANCHES.map((_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    return [250 + Math.cos(a) * 182, 250 + Math.sin(a) * 182] as const;
  });
  const idx = BRANCHES.map((b, i) => (active.has(b) ? i : -1)).filter((i) => i >= 0);
  return (
    <svg viewBox="0 0 500 500" role="img" aria-label="地支作用星盘" style={{ display: 'block', width: '100%', maxWidth: 448, margin: '0 auto' }}>
      <circle cx="250" cy="250" r="238" fill="none" stroke="#e7c486" opacity=".26" />
      <circle cx="250" cy="250" r="211" fill="none" stroke="#e7c486" opacity=".65" />
      <circle cx="250" cy="250" r="182" fill="none" stroke="#e7c486" opacity=".75" strokeWidth="1.6" />
      <circle cx="250" cy="250" r="92" fill="none" stroke="#273449" />
      <circle cx="250" cy="250" r="64" fill="#282319" stroke="#e7c486" />
      {idx.map((i, k) => {
        const n = idx[(k + 1) % idx.length];
        return <line key={i} x1={pos[i][0]} y1={pos[i][1]} x2={pos[n][0]} y2={pos[n][1]} stroke="#ecc780" strokeWidth="1.6" opacity=".85" />;
      })}
      {BRANCHES.map((b, i) => (
        <g key={b}>
          <circle cx={pos[i][0]} cy={pos[i][1]} r="25" fill={active.has(b) ? '#3a2c1c' : '#111c2d'} stroke={active.has(b) ? '#e7c486' : '#273449'} strokeWidth="1.5" />
          <text x={pos[i][0]} y={pos[i][1] + 7} textAnchor="middle" fontSize="19" fill={active.has(b) ? '#f4e6cb' : '#a5b2c6'}>{b}</text>
        </g>
      ))}
      <text x="250" y="244" textAnchor="middle" fontSize="27" fill="#f4ddb0" letterSpacing="4">命盘</text>
      <text x="250" y="276" textAnchor="middle" fontSize="14" fill="#dcc397">{active.size} 支入盘</text>
    </svg>
  );
}

function currentZodiacKey() {
  const keys = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
  const now = new Date();
  const year = now.getMonth() === 0 || (now.getMonth() === 1 && now.getDate() < 4) ? now.getFullYear() - 1 : now.getFullYear();
  return keys[((year - 4) % 12 + 12) % 12];
}

function ConsolePage() {
  const [form, setForm] = useState({ name: '', gender: 'male', mode: 'solar', date: '', time: '12:00', lon: '116.40', solar: true, date2: '' });
  const [chart, setChart] = useState<Chart | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('尚未排盘：填写生辰后，下方星盘、四柱、五行与大运将按你的命盘呈现。数据只保存在本机浏览器。');
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  function readInput(): BaziInput {
    const d = form.date.split('-').map(Number);
    const t = (form.time || '12:00').split(':').map(Number);
    if (d.length < 3 || !d[0]) throw new Error('请先填写出生日期');
    if (new Date(d[0], d[1] - 1, d[2]) > new Date()) throw new Error('出生日期不能在未来');
    return {
      name: form.name.trim() || '命主', gender: form.gender as 'male' | 'female',
      mode: form.mode as 'solar' | 'lunar', year: d[0], month: d[1], day: d[2],
      hour: t[0] || 0, minute: t[1] || 0, longitude: parseFloat(form.lon) || 116.4, trueSolar: form.solar,
    };
  }
  function go() {
    try {
      const input = readInput();
      localStorage.setItem('xuanzhi.console.profile', JSON.stringify(form));
      const c = computeChart(input);
      setChart(c); setOpen(false);
      setMsg(`排盘完成：${c.pillars.map((p) => p.gz).join(' ')}（${input.name}）· 地支关系：${relations(c).join('；') || '无明显合冲害'}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : '排盘失败'); }
  }
  function compat() {
    try {
      const a = computeChart(readInput());
      const d = form.date2.split('-').map(Number);
      if (d.length < 3 || !d[0]) throw new Error('请先填写对方生日');
      const b = computeChart({ name: '对方', gender: a.input.gender === 'male' ? 'female' : 'male', mode: 'solar', year: d[0], month: d[1], day: d[2], hour: 12, minute: 0, longitude: a.input.longitude, trueSolar: a.input.trueSolar });
      const r = computeCompat(a, b) as unknown as { score: number; summary?: string; verdict?: string };
      setChart(a);
      setMsg(`合盘参考分 ${Math.round(r.score)} · ${r.summary ?? r.verdict ?? '五行互补与日主关系见详细解读'}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : '合盘失败'); }
  }

  return (
    <>
      <header className="header"><div className="wrap header-in">
        <a className="brand" href="/LogicOraclyOrganizer/">玄知<span>/</span>国学</a>
        <nav className="nav">
          <a href="#overview">命盘总览</a><a href="#fortune">大运流年</a><a href="#rules">规则字典</a>
          <a href="/LogicOraclyOrganizer/">返回官网</a>
        </nav>
        <button className="btn" onClick={() => setOpen(true)}>{chart ? '修改生辰' : '填写生辰'}</button>
        <span className="tag">{chart ? `${chart.input.name} · ${chart.dayMaster.stem}${chart.dayMaster.element}日主` : '未填写生辰'}</span>
      </div></header>

      <main className="wrap">
        <div className="console-head">
          <div>
            <p className="mono">Xuanzhi Astrolabe / 01</p>
            <h1>八字星历工作台</h1>
            <p style={{ color: 'var(--muted)', margin: 0 }}>以四柱观本命，以大运与流年参看干支作用。</p>
          </div>
          {chart && <div className="panel" style={{ padding: '12px 18px' }}>
            <b style={{ color: 'var(--gold-heading)' }}>{chart.input.name} · {chart.dayMaster.stem}{chart.dayMaster.element}日主</b>
            <div className="mono" style={{ color: 'var(--muted)' }}>{chart.solarText}{chart.solarOffset ? ` · 真太阳时 ${chart.trueSolarText}` : ''}</div>
          </div>}
        </div>

        {open && (
          <div className="dialog-backdrop" role="presentation" onClick={() => setOpen(false)}>
            <div className="panel dialog" role="dialog" aria-modal="true" aria-label="生辰排盘" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div><h2 style={{ fontSize: 22 }}>生辰排盘</h2>
                <p className="mono" style={{ margin: '4px 0 0' }}>Birth Intake · 与 App 同口径 · 本地计算</p></div>
                <button className="btn" aria-label="关闭" onClick={() => setOpen(false)}>✕</button>
              </div>
              <div className="form" style={{ marginTop: 18 }}>
                <label>姓名<input value={form.name} maxLength={12} placeholder="命主" onChange={(e) => set('name', e.target.value)} /></label>
                <label>性别<select value={form.gender} onChange={(e) => set('gender', e.target.value)}><option value="male">男</option><option value="female">女</option></select></label>
                <label>历法<select value={form.mode} onChange={(e) => set('mode', e.target.value)}><option value="solar">公历</option><option value="lunar">农历</option></select></label>
                <label>出生日期<input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></label>
                <label>时间<input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} /></label>
                <label>出生地经度<input type="number" step="0.01" value={form.lon} onChange={(e) => set('lon', e.target.value)} style={{ width: 110 }} /></label>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 44 }}>
                  <input type="checkbox" checked={form.solar} onChange={(e) => set('solar', e.target.checked)} style={{ minHeight: 0 }} />真太阳时
                </label>
                <label>对方生日（合盘）<input type="date" value={form.date2} onChange={(e) => set('date2', e.target.value)} /></label>
              </div>
              <p style={{ color: 'var(--muted)' }} role="status">{msg}</p>
              <div className="cta">
                <button className="btn primary" onClick={go}>排盘</button>
                <button className="btn" onClick={compat}>双人合盘</button>
                <button className="btn" onClick={() => setOpen(false)}>取消</button>
              </div>
            </div>
          </div>
        )}

        {!chart ? (
          <section className="panel empty-hero">
            <div className="zodiac-stage" aria-hidden="true">
              <img className="stage-mountains" src="/LogicOraclyOrganizer/assets/zodiac/mountains.webp" alt="" />
              <div className="stage-ring" />
              <img className="stage-animal" src={`/LogicOraclyOrganizer/assets/zodiac/${currentZodiacKey()}.webp`} alt="" />
              <img className="stage-cloud" src="/LogicOraclyOrganizer/assets/zodiac/cloud.webp" alt="" />
            </div>
            <p className="mono">No Chart Yet · 今年生肖</p>
            <h2>暂无命盘数据</h2>
            <p>填写生辰后，这里将呈现地支星盘、本命四柱、五行能量与大运流年。<br />全部本地计算，不收集数据。</p>
            <button className="btn primary" onClick={() => setOpen(true)}>填写生辰排盘</button>
          </section>
        ) : (
          <>
            <div className="workbench" id="overview">
              <section className="panel" style={{ padding: 20 }}>
                <h2 style={{ fontSize: 20 }}>地支作用星盘</h2>
                <p className="mono">Branch Astrolabe</p>
                <Wheel chart={chart} />
                <p style={{ color: 'var(--muted)', textAlign: 'center' }}>
                  {chart.cycles[chart.currentCycle]?.gz}大运 · {new Date().getFullYear()} {chart.liunian.find((y) => y.year === new Date().getFullYear())?.gz}
                </p>
              </section>
              <div className="stack">
                <section className="panel" style={{ padding: 20 }}>
                  <h2 style={{ fontSize: 20 }}>本命四柱</h2>
                  <p className="mono">Natal Pillars</p>
                  <div className="pillars" style={{ marginTop: 14 }}>
                    {chart.pillars.map((p) => (
                      <div className={`pillar${p.key === 'day' ? ' day' : ''}`} key={p.key}>
                        <small>{p.name}</small><small>{p.god}</small>
                        <div className="glyph" style={{ color: EL_COLOR[STEM_EL[p.gan]] }}>{p.gan}</div>
                        <div className="glyph" style={{ color: EL_COLOR[BR_EL[p.zhi]] }}>{p.zhi}</div>
                        <small>{p.nayin}</small><small>{p.hidden.replace(/,/g, '')}</small>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel" style={{ padding: 20 }}>
                  <h2 style={{ fontSize: 20 }}>五行能量</h2>
                  <p className="mono">Five Elements</p>
                  {chart.energy.map((en) => (
                    <div className="energy-row" key={en.name}>
                      <span style={{ color: EL_COLOR[en.name] }}>{en.name}</span>
                      <span className="bar"><i style={{ width: `${en.value}%`, background: EL_COLOR[en.name] }} /></span>
                      <span className="mono" style={{ color: 'var(--muted)' }}>{en.value.toFixed(1)}%</span>
                    </div>
                  ))}
                  <p style={{ color: 'var(--muted)' }}>日主 {chart.dayMaster.stem}{chart.dayMaster.element} · {chart.strength.label} · 喜用：用 {chart.favored.yong}、喜 {chart.favored.joy}、忌 {chart.favored.avoid}（{chart.favored.basis}）</p>
                </section>
              </div>
            </div>

            <section className="panel section" id="fortune" style={{ padding: 20, marginTop: 16 }}>
              <h2 style={{ fontSize: 20 }}>大运流年</h2>
              <p className="mono">Fortune Timeline · 约 {chart.qiyun.years} 岁起运 · 规则模型分，非预测</p>
              <table><thead><tr><th>大运</th><th>起止年份</th><th>流年</th></tr></thead>
                <tbody>{chart.cycles.map((c, i) => (
                  <tr key={c.gz + c.startYear} style={i === chart.currentCycle ? { background: 'var(--selected)' } : undefined}>
                    <td style={{ color: 'var(--gold-heading)' }}>{c.gz}</td>
                    <td>{c.startYear} — {c.startYear + 9}</td>
                    <td>{(chart.cycleYears[i] ?? []).map((y) => `${y.year}${y.gz}`).join(' · ')}</td>
                  </tr>
                ))}</tbody></table>
            </section>

            <div className="result-grid">
              {[
                ['农历 / 胎命身', `${chart.lunarText} · 胎元 ${chart.palaces.taiyuan} · 命宫 ${chart.palaces.minggong} · 身宫 ${chart.palaces.shengong} · 旬空 ${chart.palaces.kongwang}`],
                ['地支关系', relations(chart).join('；') || '无明显合冲害'],
                ['流年（规则模型分）', chart.liunian.slice(0, 10).map((y) => `${y.year}${y.gz} ${y.score}`).join(' · ')],
                ['真太阳时', chart.solarOffset ? `偏移 ${chart.solarOffset} 分钟 → ${chart.trueSolarText}` : '未启用校正'],
              ].map(([title, body]) => (
                <div className="result" key={title}><b>{title}</b>{body}</div>
              ))}
            </div>
          </>
        )}

        <section className="panel section" id="rules" style={{ padding: 20, marginTop: 16 }}>
          <h2 style={{ fontSize: 20 }}>规则字典</h2>
          <p className="mono">Rule Dictionary</p>
          <p style={{ color: 'var(--muted)' }}>先识别关系，再按流派判定是否生效。外围维度独立，不纳入统计。</p>
          <div className="grid3">
            {[['合局结构', '六合、三合、半合（生地／墓库）、三会、天干五合、天合地合'],
              ['地支作用', '冲、刑、害（穿）、破'],
              ['时序结构', '伏吟、反吟、岁运并临、干同支冲、干冲支同'],
              ['墓库动作', '入墓、冲墓、开库、刑墓'],
              ['合的修饰', '争合、妒合、合绊、遥合、隔合、贪合忘克、合化'],
              ['生克与位置', '天干冲克、生、克、泄、耗、比劫、贴身、隔支、拱夹']].map(([title, body]) => (
              <article className="mini" key={title}><h3>{title}</h3><p>{body}</p></article>
            ))}
          </div>
        </section>

        <footer className="footer">
          <span>玄知 / 国学 · 传统命理可视化</span>
          <span>命盘由本地引擎实时计算 · 分数为规则模型分 · 档案只存本机</span>
        </footer>
      </main>
    </>
  );
}
