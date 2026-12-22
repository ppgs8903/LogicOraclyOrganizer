/**
 * @file web/src/console/main.tsx — PC 控制台入口（shadcn 组件）
 * @module web/console
 * @why PC 展示不嵌 H5：独立 React 控制台，shadcn/ui 组件 + 同一套排盘引擎，
 *      单文件构建部署到 LogicOraclyOrganizer/console.html。
 */
import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { computeChart, type BaziInput, type Chart } from '@/lib/bazi';
import { computeCompat, type CompatResult } from '@/lib/compat';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import '@/styles/app.css';
import './console.css';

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

function parseDateTime(date: string, time: string) {
  if (!date || !time) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return { year, month, day, hour, minute };
}

function Astrolabe({ chart }: { chart: Chart }) {
  const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const active = new Set(chart.pillars.map((p) => p.gz[1]));
  const pos = branches.map((_, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    return [210 + Math.cos(angle) * 168, 210 + Math.sin(angle) * 168] as const;
  });
  const activeIdx = branches.map((b, i) => (active.has(b) ? i : -1)).filter((i) => i >= 0);
  return (
    <svg className="astrolabe" viewBox="0 0 420 420" role="img" aria-label="地支作用星盘">
      <circle cx="210" cy="210" r="196" fill="none" stroke="#273449" />
      <circle cx="210" cy="210" r="168" fill="none" stroke="#273449" strokeDasharray="2 5" />
      <circle cx="210" cy="210" r="92" fill="none" stroke="#273449" />
      <circle cx="210" cy="210" r="64" fill="#282319" stroke="#e7c486" />
      {activeIdx.map((i, k) => {
        const next = activeIdx[(k + 1) % activeIdx.length];
        return <line key={i} x1={pos[i][0]} y1={pos[i][1]} x2={pos[next][0]} y2={pos[next][1]}
          stroke="#ecc780" strokeWidth="1.6" opacity="0.85" />;
      })}
      {branches.map((branch, i) => (
        <g key={branch}>
          <circle cx={pos[i][0]} cy={pos[i][1]} r="24"
            fill={active.has(branch) ? '#282319' : '#111c2d'}
            stroke={active.has(branch) ? '#e7c486' : '#273449'} strokeWidth="1.5" />
          <text x={pos[i][0]} y={pos[i][1] + 7} textAnchor="middle" fontSize="19"
            fill={active.has(branch) ? '#f4e6cb' : '#a5b2c6'}>{branch}</text>
        </g>
      ))}
      <text x="210" y="204" textAnchor="middle" fontSize="24" fill="#f4e6cb">命盘</text>
      <text x="210" y="232" textAnchor="middle" fontSize="12" fill="#a5b2c6">{active.size} 支入盘</text>
    </svg>
  );
}

function App() {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [mode, setMode] = useState<'solar' | 'lunar'>('solar');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [longitude, setLongitude] = useState('116.4');
  const [trueSolar, setTrueSolar] = useState(true);
  const [error, setError] = useState('');
  const [chart, setChart] = useState<Chart | null>(null);
  const [partnerDate, setPartnerDate] = useState('');
  const [partnerTime, setPartnerTime] = useState('12:00');
  const [compat, setCompat] = useState<CompatResult | null>(null);
  const [zodiac, setZodiac] = useState<string>(
    () => localStorage.getItem('xuanzhi.zodiac.v1') || currentZodiac()[0],
  );
  const thisYear = useMemo(currentZodiac, []);

  const runChart = () => {
    const parsed = parseDateTime(date, time);
    if (!parsed) return setError('请先把出生日期和时间填完整（默认不拿今天冒充生日）。');
    if (new Date(parsed.year, parsed.month - 1, parsed.day, parsed.hour, parsed.minute) > new Date()) {
      return setError('出生日期不能晚于今天，请核对后再排盘。');
    }
    setError('');
    const input: BaziInput = {
      name: name.trim() || '命主', gender, mode, ...parsed,
      longitude: Number(longitude) || 116.4, trueSolar, deductDst: true,
    };
    const result = computeChart(input);
    setChart(result);
    localStorage.setItem('xuanzhi.profile.v1', JSON.stringify({ self: input, entered: true }));
  };

  const runCompat = () => {
    if (!chart) return setError('请先生成自己的命盘。');
    const parsed = parseDateTime(partnerDate, partnerTime);
    if (!parsed) return setError('请先选对方的出生日期和时间。');
    setError('');
    const partner = computeChart({
      name: '对方', gender: gender === 'male' ? 'female' : 'male', mode: 'solar', ...parsed,
      longitude: 116.4, trueSolar: true, deductDst: true,
    });
    setCompat(computeCompat(chart, partner));
  };

  return (
    <div className="console-shell">
      <aside className="console-side">
        <div className="console-brand">玄知国学<small>PC 控制台 · shadcn</small></div>
        <img className="console-hero" src={`assets/zodiac/${thisYear[0]}.webp`} alt={`今年生肖${thisYear[1]}`} />
        <Badge variant="outline">今年生肖 · {thisYear[1]} · {thisYear[2]}</Badge>
        <Separator />
        <p className="console-note">全部本地计算，数据只存浏览器。内容仅供传统文化参考。</p>
        <nav className="console-links">
          <a href="index.html">官网首页</a>
          <a href="use.html">使用说明</a>
          <a href="privacy.html">隐私政策</a>
          <a href="terms.html">服务条款</a>
          <a href="support.html">支持</a>
        </nav>
      </aside>

      <main className="console-main">
        <header className="console-top">
          <div>
            <h1>排盘控制台</h1>
            <p>桌面宽屏工作台 · shadcn/ui 组件 · 与 App 同一套排盘引擎</p>
          </div>
          <Badge>{chart ? `${chart.input.name} · ${chart.dayMaster.stem}${chart.dayMaster.element}` : '未填写生辰'}</Badge>
        </header>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <Tabs defaultValue="chart" className="console-tabs">
          <TabsList>
            <TabsTrigger value="chart">排盘</TabsTrigger>
            <TabsTrigger value="trend">运势趋势</TabsTrigger>
            <TabsTrigger value="compat">双人合盘</TabsTrigger>
            <TabsTrigger value="zodiac">十二生肖</TabsTrigger>
            <TabsTrigger value="settings">设置</TabsTrigger>
          </TabsList>

          <TabsContent value="chart" className="console-grid">
            <Card>
              <CardHeader><CardTitle>生辰参数</CardTitle><CardDescription>日期默认为空，填你的生日</CardDescription></CardHeader>
              <CardContent className="console-form">
                <div><Label>命主称谓</Label><Input value={name} maxLength={12} placeholder="选填备注" onChange={(e) => setName(e.target.value)} /></div>
                <div className="console-row">
                  <div><Label>历法</Label>
                    <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="solar">公历</SelectItem><SelectItem value="lunar">农历</SelectItem></SelectContent>
                    </Select></div>
                  <div><Label>性别</Label>
                    <Select value={gender} onValueChange={(v) => setGender(v as typeof gender)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="male">男 · 乾造</SelectItem><SelectItem value="female">女 · 坤造</SelectItem></SelectContent>
                    </Select></div>
                </div>
                <div className="console-row">
                  <div><Label>出生日期</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                  <div><Label>出生时刻</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
                </div>
                <div><Label>出生地经度（真太阳时）</Label><Input type="number" step="0.1" value={longitude} onChange={(e) => setLongitude(e.target.value)} /></div>
                <div className="console-switch"><Label>真太阳时校准</Label><Switch checked={trueSolar} onCheckedChange={setTrueSolar} /></div>
                <Button size="lg" onClick={runChart}>开始排盘</Button>
                <div className="console-ad"><Badge variant="outline">广告</Badge><span>广告位预留</span></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>命盘</CardTitle><CardDescription>四柱 · 五行 · 喜用 · 大运</CardDescription></CardHeader>
              <CardContent>
                {!chart ? (
                  <div className="console-empty"><Skeleton className="h-24 w-full" /><p>还没有命盘。左侧填好生辰点「开始排盘」，未填时不拿示例冒充你的命盘。</p></div>
                ) : (
                  <>
                    <div className="console-kpis">
                      <div><b>{chart.dayMaster.stem}{chart.dayMaster.element}</b><span>日主</span></div>
                      <div><b>{chart.strength.label}</b><span>身强弱 {chart.strength.score} 分</span></div>
                      <div><b>喜{chart.favored.yong}{chart.favored.joy}</b><span>忌{chart.favored.avoid}</span></div>
                      <div><b>{chart.qiyun.years}岁{chart.qiyun.months}月</b><span>起运</span></div>
                    </div>
                    <Astrolabe chart={chart} />
                    <div className="console-pillars">
                      {chart.pillars.map((pillar) => (
                        <div key={pillar.name} className="console-pillar">
                          <span>{pillar.name}</span><strong>{pillar.gz}</strong>
                          <Badge variant="secondary">{pillar.god}</Badge>
                          <small>藏干 {pillar.hidden}<br />{pillar.nayin} · {pillar.dishi}</small>
                        </div>
                      ))}
                    </div>
                    <Separator />
                    <div className="console-bars">
                      {chart.energy.map((item) => (
                        <div key={item.name}><span>{item.name}</span><Progress value={item.value} /><span>{item.value}%</span></div>
                      ))}
                    </div>
                    <p className="console-note">{chart.favored.reason}</p>
                    <Table>
                      <TableHeader><TableRow><TableHead>大运</TableHead><TableHead>十神</TableHead><TableHead>年份</TableHead><TableHead>规则模型分</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {chart.cycles.map((cycle) => (
                          <TableRow key={cycle.gz + cycle.startYear}>
                            <TableCell>{cycle.gz}{cycle.current ? ' · 当前' : ''}</TableCell>
                            <TableCell>{cycle.ganGod}</TableCell>
                            <TableCell>{cycle.startYear}–{cycle.endYear}</TableCell>
                            <TableCell>{cycle.score}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trend">
            <Card><CardHeader><CardTitle>运势趋势</CardTitle><CardDescription>规则模型分，非预测</CardDescription></CardHeader>
              <CardContent>
                {!chart ? <p className="console-note">先在排盘页生成命盘。</p> : (
                  <Table>
                    <TableHeader><TableRow><TableHead>流年</TableHead><TableHead>干支</TableHead><TableHead>十神</TableHead><TableHead>分数</TableHead></TableRow></TableHeader>
                    <TableBody>{chart.liunian.map((year) => (
                      <TableRow key={year.year}><TableCell>{year.year}</TableCell><TableCell>{year.gz}</TableCell><TableCell>{year.ganGod}</TableCell><TableCell>{year.score}</TableCell></TableRow>
                    ))}</TableBody>
                  </Table>
                )}
              </CardContent></Card>
          </TabsContent>

          <TabsContent value="compat" className="console-grid">
            <Card><CardHeader><CardTitle>对方生辰</CardTitle></CardHeader>
              <CardContent className="console-form">
                <div><Label>出生日期</Label><Input type="date" value={partnerDate} onChange={(e) => setPartnerDate(e.target.value)} /></div>
                <div><Label>出生时刻</Label><Input type="time" value={partnerTime} onChange={(e) => setPartnerTime(e.target.value)} /></div>
                <Button size="lg" onClick={runCompat}>生成双人合盘</Button>
              </CardContent></Card>
            <Card><CardHeader><CardTitle>合盘结果</CardTitle></CardHeader>
              <CardContent>
                {!compat ? <p className="console-note">先生成自己的命盘，再填对方生辰。</p> : (
                  <>
                    <div className="console-score">{compat.score}<small> 分 · 规则模型</small></div>
                    <h3>{compat.advantage.tag}</h3><p className="console-note">{compat.advantage.body}</p>
                    <h3>{compat.conflict.tag}</h3><p className="console-note">{compat.conflict.body}</p>
                  </>
                )}
              </CardContent></Card>
          </TabsContent>

          <TabsContent value="zodiac">
            <Card><CardHeader><CardTitle>十二生肖</CardTitle><CardDescription>默认当前年份生肖，选择只存本机</CardDescription></CardHeader>
              <CardContent className="console-zgrid">
                {ZODIACS.map(([key, label, branch]) => (
                  <Button key={key} variant={zodiac === key ? 'default' : 'outline'} className="console-zcell"
                    onClick={() => { setZodiac(key); localStorage.setItem('xuanzhi.zodiac.v1', key); }}>
                    <img src={`assets/zodiac/${key}.webp`} alt={`属${label}`} />
                    <span>{label} · {branch}{key === thisYear[0] ? ' · 今年' : ''}</span>
                  </Button>
                ))}
              </CardContent></Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card><CardHeader><CardTitle>设置与协议</CardTitle><CardDescription>玄知国学 v1.0.0</CardDescription></CardHeader>
              <CardContent className="console-form">
                <p className="console-note">数据只存本机 · 内容仅供传统文化参考，不构成医疗、法律、投资或人生决策建议。</p>
                <div className="console-links-row">
                  <Button variant="outline" asChild><a href="privacy.html">隐私政策</a></Button>
                  <Button variant="outline" asChild><a href="terms.html">服务条款</a></Button>
                  <Button variant="outline" asChild><a href="support.html">支持与联系</a></Button>
                </div>
                <Button variant="destructive" onClick={() => {
                  localStorage.removeItem('xuanzhi.profile.v1');
                  localStorage.removeItem('xuanzhi.zodiac.v1');
                  setChart(null); setCompat(null);
                }}>清除本机档案</Button>
              </CardContent></Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
