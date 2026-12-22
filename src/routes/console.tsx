import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
const NativeSelect = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...props} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]" />
);
const FieldError = ({ message }: { message?: string }) =>
  message ? <span role="alert" style={{ color: '#f18e8e', fontSize: 12 }}>{message}</span> : null;

const intakeSchema = z.object({
  name: z.string().max(12, '姓名最多 12 字').optional(),
  gender: z.enum(['male', 'female']),
  mode: z.enum(['solar', 'lunar']),
  date: z.string().min(1, '请填写出生日期').refine((v) => new Date(v) <= new Date(), '出生日期不能在未来'),
  time: z.string().min(1, '请填写出生时间'),
  lon: z.coerce.number().min(-180, '经度范围 -180~180').max(180, '经度范围 -180~180'),
  solar: z.boolean(),
  date2: z.string().optional(),
});
type IntakeValues = z.infer<typeof intakeSchema>;
import { createFileRoute } from '@tanstack/react-router';
import { computeChart, dimScoreOf, type BaziInput, type Chart } from '../lib/bazi';
import { computeCompat, type CompatResult } from '../lib/compat';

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
  const [rot, setRot] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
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
    <svg viewBox="0 0 500 500" role="img" aria-label="地支作用星盘（可拖拽旋转）"
      style={{ display: 'block', width: '100%', maxWidth: 448, margin: '0 auto', cursor: 'grab', touchAction: 'none', transform: `rotate(${rot}deg)`, transition: drag === null ? 'transform .5s cubic-bezier(.34,1.8,.4,1)' : 'none' }}
      onPointerDown={(e) => setDrag(e.clientX)}
      onPointerMove={(e) => { if (drag !== null) { setRot((r) => r + (e.clientX - drag) / 3); setDrag(e.clientX); } }}
      onPointerUp={() => { setDrag(null); setRot((r) => Math.round(r / 30) * 30); }}
      onPointerLeave={() => { if (drag !== null) { setDrag(null); setRot((r) => Math.round(r / 30) * 30); } }}>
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

function DailyDraw() {
  const signs = [
    ['上上', '云开见月，诸事顺遂，宜进取。'], ['上吉', '贵人相助，稳中求进。'],
    ['中吉', '小有波折，守正待时。'], ['中平', '平常心是道，宜整理内务。'],
    ['小吉', '微光初现，积小胜为大胜。'], ['宜守', '暂避锋芒，蓄势待发。'],
  ] as const;
  const day = Math.floor(Date.now() / 86400000);
  const sign = signs[day % signs.length];
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="flip-scene">
      <button type="button" className={`flip-card${flipped ? ' flipped' : ''}`} onClick={() => setFlipped((f) => !f)} aria-label="翻开今日签">
        <span className="flip-face"><span className="mono">玄知国学</span><span className="sign">签</span><span>点击翻牌</span></span>
        <span className="flip-face flip-back"><span className="sign">{sign[0]}</span><span>{sign[1]}</span><span className="mono">当日固定一签</span></span>
      </button>
    </div>
  );
}

function ConsolePage() {
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<IntakeValues>({ resolver: zodResolver(intakeSchema), defaultValues: { name: '', gender: 'male', mode: 'solar', date: '', time: '12:00', lon: 116.4, solar: true, date2: '' } });
  const [chart, setChart] = useState<Chart | null>(null);
  const [compatResult, setCompatResult] = useState<CompatResult | null>(null);
  const [msg, setMsg] = useState('尚未排盘：填写生辰后，下方星盘、四柱、五行与大运将按你的命盘呈现。数据只保存在本机浏览器。');
  
  function readInput(values: IntakeValues): BaziInput {
    const d = values.date.split('-').map(Number);
    const t = values.time.split(':').map(Number);
    return {
      name: values.name?.trim() || '命主', gender: values.gender, mode: values.mode,
      year: d[0], month: d[1], day: d[2], hour: t[0] || 0, minute: t[1] || 0,
      longitude: values.lon, trueSolar: values.solar,
    };
  }
  const go = handleSubmit((values) => {
    try {
      const input = readInput(values);
      localStorage.setItem('xuanzhi.console.profile', JSON.stringify(values));
      const c = computeChart(input);
      setChart(c);
      setMsg(`排盘完成：${c.pillars.map((p) => p.gz).join(' ')}（${input.name}）· 地支关系：${relations(c).join('；') || '无明显合冲害'}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : '排盘失败'); }
  });
  const compat = handleSubmit((values) => {
    try {
      const a = computeChart(readInput(values));
      const d = (values.date2 ?? '').split('-').map(Number);
      if (d.length < 3 || !d[0]) throw new Error('请先填写对方生日');
      const b = computeChart({ name: '对方', gender: a.input.gender === 'male' ? 'female' : 'male', mode: 'solar', year: d[0], month: d[1], day: d[2], hour: 12, minute: 0, longitude: a.input.longitude, trueSolar: a.input.trueSolar });
      const r = computeCompat(a, b);
      setChart(a);
      setCompatResult(r);
      setMsg(`合盘参考分 ${Math.round(r.score)} · ${r.advantage.tag}`);
    } catch (e) { setMsg(e instanceof Error ? e.message : '合盘失败'); }
  });

  return (
    <>
      <header className="header"><div className="wrap header-in">
        <a className="brand" href="/LogicOraclyOrganizer/">玄知<span>/</span>国学</a>
        <nav className="nav">
          <a href="#overview">命盘总览</a><a href="#fortune">大运流年</a><a href="#rules">规则字典</a>
          <a href="/LogicOraclyOrganizer/">返回官网</a>
        </nav>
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

        <section className="panel intake-region" aria-label="生辰排盘">
          <div className="intake-grid">
            <div>
              <h2 style={{ fontSize: 22 }}>生辰排盘</h2>
              <p className="mono" style={{ margin: '4px 0 18px' }}>Birth Intake · 与 App 同口径 · 本地计算</p>
              <div className="form-grid">
                <Label>姓名<Input maxLength={12} placeholder="命主" {...register('name')} /><FieldError message={errors.name?.message} /></Label>
                <Label>性别<NativeSelect {...register('gender')}><option value="male">男</option><option value="female">女</option></NativeSelect></Label>
                <Label>历法<NativeSelect {...register('mode')}><option value="solar">公历</option><option value="lunar">农历</option></NativeSelect></Label>
                <Label>出生日期<Input type="date" aria-invalid={!!errors.date} {...register('date')} /><FieldError message={errors.date?.message} /></Label>
                <Label>时间<Input type="time" {...register('time')} /><FieldError message={errors.time?.message} /></Label>
                <Label>出生地经度<Input type="number" step="0.01" {...register('lon')} /><FieldError message={errors.lon?.message} /></Label>
                <Label>对方生日（合盘）<Input type="date" {...register('date2')} /></Label>
                <Label className="check"><Input type="checkbox" {...register('solar')} />真太阳时校准</Label>
              </div>
              <div className="cta" style={{ marginTop: 18 }}>
                <Button onClick={go}>排盘</Button>
                <Button variant="outline" onClick={compat}>双人合盘</Button>
              </div>
              <p style={{ color: 'var(--muted)', margin: '14px 0 0' }} role="status">{msg}</p>
            </div>
            <div className="zodiac-stage" aria-hidden="true">
              <img className="stage-mountains" src="/LogicOraclyOrganizer/assets/zodiac/mountains.webp" alt="" />
              <div className="stage-ring" />
              <img className="stage-animal" src={`/LogicOraclyOrganizer/assets/zodiac/${currentZodiacKey()}.webp`} alt="" />
              <img className="stage-cloud" src="/LogicOraclyOrganizer/assets/zodiac/cloud.webp" alt="" />
            </div>
          </div>
        </section>

        {!chart ? (
          <section className="panel empty-hero">
            <p className="mono">No Chart Yet</p>
            <h2>暂无命盘数据</h2>
            <p>在上方填写生辰并点击「排盘」，这里将呈现地支星盘、本命四柱、五行能量与大运流年。</p>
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

        
            {chart && (<>
            <section className="panel section" style={{ padding: 20, marginTop: 16 }}>
              <h2 style={{ fontSize: 20 }}>命盘详情</h2>
              <p className="mono">Chart Detail · 与 App 同口径</p>
              <table><thead><tr><th>柱</th><th>干支</th><th>十神</th><th>藏干（十神）</th><th>纳音</th><th>十二长生</th><th>神煞</th></tr></thead>
                <tbody>{chart.pillars.map((p) => (
                  <tr key={p.key}><td>{p.name}</td><td style={{ color: 'var(--gold-heading)' }}>{p.gz}</td><td>{p.god}</td>
                  <td>{p.hiddenText}</td><td>{p.nayin}</td><td>{p.dishi}</td><td>{p.shensha.join('、') || '—'}</td></tr>
                ))}</tbody></table>
              <div className="result-grid">
                {[
                  ['身强弱', `${chart.strength.label} · 同类能量 ${(chart.strength.ratio * 100).toFixed(0)}% · 四因分 ${chart.strength.score}（得令 ${chart.strength.basis.month} / 得地 ${chart.strength.basis.roots} / 得生得助 ${chart.strength.basis.support}）`],
                  ['喜用神', `用 ${chart.favored.yong} · 喜 ${chart.favored.joy} · 忌 ${chart.favored.avoid}（${chart.favored.basis}${chart.favored.climate ? ' · ' + chart.favored.climate : ''}）${chart.favored.reason}`],
                  ['胎元 / 命宫 / 身宫 / 旬空', `${chart.palaces.taiyuan} / ${chart.palaces.minggong} / ${chart.palaces.shengong} / ${chart.palaces.kongwang}`],
                  ['星宿', `${chart.xiu.name} · ${chart.xiu.luck}`],
                  ['农历', chart.lunarText],
                  ['起运', `${chart.qiyun.years} 岁 ${chart.qiyun.months} 个月 ${chart.qiyun.days} 天起运`],
                ].map(([title, body]) => <div className="result" key={title}><b>{title}</b>{body}</div>)}
              </div>
            </section>

            <section className="panel section" style={{ padding: 20, marginTop: 16 }}>
              <h2 style={{ fontSize: 20 }}>运势趋势</h2>
              <p className="mono">Trend · 规则模型分，非预测</p>
              <div className="result-grid">
                {(['综合', '事业', '财运', '情感'] as const).map((dim) => {
                  const year = chart.liunian.find((y) => y.year === new Date().getFullYear());
                  const score = year ? dimScoreOf(chart.dayMaster.stem, year.gz, chart.favored, dim, chart.input.gender) : 0;
                  return <div className="result" key={dim}><b>{dim} · {score}</b>
                    <span className="bar" style={{ display: 'block', marginTop: 8 }}><i style={{ width: `${score}%`, background: 'var(--gold)' }} /></span>
                    <span>{year ? `${year.year} ${year.gz} · ${year.ganGod}` : ''}</span></div>;
                })}
              </div>
              <h3 style={{ fontSize: 17, margin: '20px 0 8px' }}>今年流月</h3>
              <table><thead><tr><th>月份</th><th>干支</th><th>十神</th><th>模型分</th></tr></thead>
                <tbody>{chart.liuyue.map((m) => (
                  <tr key={m.month}><td>{m.month} 月</td><td style={{ color: 'var(--gold-heading)' }}>{m.gz}</td><td>{m.ganGod}</td><td>{m.score}</td></tr>
                ))}</tbody></table>
            </section>

            {compatResult && (
              <section className="panel section" style={{ padding: 20, marginTop: 16 }}>
                <h2 style={{ fontSize: 20 }}>双人合盘 · 参考分 {Math.round(compatResult.score)}</h2>
                <p className="mono">Compatibility</p>
                <div className="result-grid">
                  <div className="result"><b>{compatResult.advantage.tag}</b>{compatResult.advantage.body}</div>
                  <div className="result"><b>{compatResult.conflict.tag}</b>{compatResult.conflict.body}</div>
                  <div className="result"><b>合冲明细</b>
                    六合 {compatResult.matches.he.join('、') || '—'} · 三合 {compatResult.matches.sanHe.join('、') || '—'} ·
                    冲 {compatResult.matches.chong.join('、') || '—'} · 刑 {compatResult.matches.xing.join('、') || '—'}</div>
                  <div className="result"><b>五行对比</b>
                    {compatResult.elements.map((e) => `${e.name} ${e.a.toFixed(0)}% / ${e.b.toFixed(0)}%`).join(' · ')}</div>
                </div>
              </section>
            )}

</>)}

        
        <section className="panel section" style={{ padding: 20, marginTop: 16, textAlign: 'center' }}>
          <h2 style={{ fontSize: 20 }}>每日一签</h2>
          <p className="mono">Daily Draw · 静心一念，翻牌揭晓</p>
          <DailyDraw />
        </section>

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
