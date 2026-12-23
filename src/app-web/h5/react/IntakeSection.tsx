/**
 * @file web/src/h5/react/IntakeSection.tsx — 生辰排盘（sec-intake）React 版
 * @module web/h5/react
 * @why 1:1 移植第二阶段：把参考稿里「静态 markup + 内联脚本 + h5.ts 里的校准逻辑」
 *      合成一个自洽的 React 组件。类名、id、结构逐字保留，视觉不受影响；
 *      原来的 DOM 操作改成 state。
 * @deps react, ../chart（branches）, ../calibration（真太阳时/农历/时区）, ../h5-report（chartSeal）, ./H5Select
 * @used-by web/src/pages/H5Page.tsx（portal 到 markup 里的 #sec-intake）
 *
 * 从参考稿搬过来的三块逻辑：
 * 1. 历法模式切换（公历/农历/四柱反推）：install.ts 里 mode-tab 那条链路 + switch 时日期缓冲
 * 2. 校准面板（真太阳时、历史夏令时、子时换日）：install.ts 的 renderCalibration，逐条文案照抄
 * 3. 性别切换 / 此刻重置 / 开始排盘：参考稿 inline 脚本里对应的事件
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import { LunarMonth } from 'lunar-typescript';

import { type BaziInput, computeChart, hasLeapMonth } from '@/lib/bazi'
import { CITIES } from '@/lib/cities'
import { loadProfile, saveProfile } from '@/lib/store';

import { branches } from '../chart';
import { calibrate, lunarToSolar, solarToLunar, zonedClock } from '../calibration';
import { chartSeal } from '../h5-report';
import { DatePicker } from '@/components/intake/date-picker';
import { TimePicker } from '@/components/intake/time-picker';
import { H5Select } from './H5Select';
import { ZodiacPicker } from './ZodiacPicker';
import { AdSlot } from './AdSlot';
import { bridge } from '@/bridge';
import { hasEntered } from '@/lib/store';

/** 排盘方式（form-heading 右侧那个小下拉 + 三 tab 共用一套状态） */
type CalendarMode = 'solar' | 'lunar' | 'pillars';

const MODE_OPTIONS = [
  { value: 'solar', label: '公历排盘' },
  { value: 'lunar', label: '农历排盘' },
  { value: 'pillars', label: '四柱反推' },
];

/** 小下拉里多一项禁用占位（参考稿原生 option 就有），增强后的菜单会自动过滤掉它 */
const MODE_PICKER_OPTIONS = [{ value: '', label: '选择排盘方式', disabled: true }, ...MODE_OPTIONS];

/** 城市列表在 @/lib/cities（与合盘「填写对方资料」共用同一份经度表） */

const ZI_RULES = [
  { value: 'late', label: '早晚子时分界（00:00 换日）' },
  { value: 'early', label: '夜子时归当日（23:00 换日）' },
];

/** 四柱反推面板里的四根柱子（留空，由用户填真实四柱；placeholder 给对应示例） */
const REVERSE_PILLARS = [
  { label: '年柱', value: '', hint: '壬申' },
  { label: '月柱', value: '', hint: '戊申' },
  { label: '日柱', value: '', hint: '丁卯' },
  { label: '时柱', value: '', hint: '丁未' },
];

const inputClass =
  'w-full min-h-10 rounded bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none';
const monoInputClass = inputClass.replace('font-body text-body-md', 'font-mono text-mono-md tabular-nums');
const selectClass =
  'w-full rounded bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none';


/** 把输入框里的日期/时间解析成数字，非法返回 null */
const parseDate = (value: string) => {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
};

const parseTime = (value: string) => {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(value.trim());
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
};

const signed = (n: number, digits = 0) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)} 分`;

/** 校准结果的文本行；strong 是第一行（加粗），其余是 p */
type CalLine = { tag: 'strong' | 'p'; text: string };

export function IntakeSection() {
  // 初值取自本地档案：用户上次排过的生辰/姓名/城市，重开 App 原样回来
  const stored = loadProfile().self;
  const [mode, setMode] = useState<CalendarMode>(stored.mode === 'lunar' ? 'lunar' : 'solar');
  const [gender, setGender] = useState<'男' | '女'>(stored.gender === 'female' ? '女' : '男');
  const [name, setName] = useState(hasEntered() ? stored.name : '');
  /** 初始化时间：打开页面（此刻）重置为当前时刻，而不是沿用上次保存的出生日期 */
  const initialNow = useMemo(() => {
    const now = zonedClock(new Date(), 'Asia/Shanghai');
    const lunar = solarToLunar(now.date);
    return { solarDate: now.date, lunarDate: lunar.date, leap: lunar.leap, time: now.time };
  }, []);
  const [solarDate, setSolarDate] = useState(initialNow.solarDate);
  const [lunarDate, setLunarDate] = useState(initialNow.lunarDate);
  const [leap, setLeap] = useState(initialNow.leap);
  const [time, setTime] = useState(initialNow.time);
  const [cityIndex, setCityIndex] = useState(() => {
    const index = CITIES.findIndex((city) => Math.abs(Number(city.value) - Number(stored.longitude ?? 116.4)) < 0.6);
    return index >= 0 ? index : 0;
  });
  const [ziRule, setZiRule] = useState<'late' | 'early'>(stored.ziRule === 'early' ? 'early' : 'late');
  const [trueSolar, setTrueSolar] = useState(true);
  const [deductDst, setDeductDst] = useState(stored.deductDst !== false);
  // PC 控制台默认展开出生时刻校准，表单不被折叠藏起来
  const [calOpen, setCalOpen] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 && document.body.classList.contains('pc-console'),
  );
  const [formError, setFormError] = useState('');
  const [dateTouched, setDateTouched] = useState(hasEntered());
  /** 四柱干支：默认由当前选择的日期/时刻自动排出；手动改字则作为反推输入 */
  const [pillarValues, setPillarValues] = useState<string[]>(() => {
    try {
      return computeChart(stored).pillars.map((pillar) => pillar.gz);
    } catch {
      return ['', '', '', ''];
    }
  });

  const headingRef = useRef<HTMLDivElement>(null);

  // 日期 / 时刻 / 经度 / 换日规则变化时重算四柱，保证切到「四柱反推」看到的是真实生成的干支
  useEffect(() => {
    const clock = parseTime(time);
    if (!clock) return;
    const rawDate = mode === 'lunar' ? lunarDate : solarDate;
    const parsed = parseDate(rawDate);
    if (!parsed) return;
    try {
      const chart = computeChart({
        name: name.trim() || '命主',
        gender: gender === '女' ? 'female' : 'male',
        mode: mode === 'lunar' ? 'lunar' : 'solar',
        year: parsed.year,
        month: parsed.month,
        day: parsed.day,
        hour: clock.hour,
        minute: clock.minute,
        isLeapMonth: mode === 'lunar' ? leap : false,
        longitude: Number(CITIES[cityIndex].value),
        trueSolar,
        deductDst,
        zone: CITIES[cityIndex]?.zone === 'Asia/Taipei' ? 'Asia/Taipei' : 'Asia/Shanghai',
        ziRule,
      });
      setPillarValues(chart.pillars.map((pillar) => pillar.gz));
    } catch {
      /* 输入暂时还不成盘（例如农历日期打到一半）时保持原值，等下一次输入 */
    }
  }, [mode, solarDate, lunarDate, leap, time, cityIndex, trueSolar, deductDst, ziRule, name, gender]);

  // 参考稿给标题栏盖了一枚「命盘印章」装饰（chartSeal('intake')），逻辑保留，直接复用原函数
  useEffect(() => {
    const node = headingRef.current;
    if (!node) return;
    const seal = chartSeal('intake');
    node.append(seal);
    return () => seal.remove();
  }, []);

  /**
   * 开始排盘：把输入收成一份档案 → 存本地 → 整页重载让所有界面按新命盘重建。
   *
   * 为什么重载而不是增量改 DOM：五屏的几十个模块都是在「命盘已定」的前提下一次性构建的
   * （星盘、二十八宿、大运曲线、报告正文都写死在构建时），重载一次最干净也最不容易出错。
   *
   * @side-effects 写 localStorage；触发 location.reload()
   */
  const handleGenerate = () => {
    if (!dateTouched) {
      setFormError('日期还是今天的示例值，请先选择你的出生日期和时间再排盘。');
      return;
    }
    const clock = parseTime(time);
    let input: BaziInput | null = null;

    {
      const date = parseDate(mode === 'lunar' ? lunarDate : solarDate);
      if (!date || !clock) {
        setFormError('请先把出生日期和时间填完整。');
        return;
      }
      input = {
        name: name.trim() || '命主',
        gender: gender === '女' ? 'female' : 'male',
        mode: mode === 'lunar' ? 'lunar' : 'solar',
        year: date.year,
        month: date.month,
        day: date.day,
        hour: clock.hour,
        minute: clock.minute,
        isLeapMonth: mode === 'lunar' ? leap : false,
        longitude: Number(CITIES[cityIndex].value),
        trueSolar,
        deductDst,
        zone: CITIES[cityIndex]?.zone === 'Asia/Taipei' ? 'Asia/Taipei' : 'Asia/Shanghai',
        ziRule,
      };
    }

    if (input.mode === 'solar') {
      const picked = new Date(input.year, input.month - 1, input.day, input.hour, input.minute);
      if (picked.getTime() > Date.now()) {
        setFormError('出生日期不能晚于今天，请核对后再排盘。');
        return;
      }
      if (input.year < 1901) {
        setFormError('年份请填 1901 年之后。');
        return;
      }
    }
    setFormError('');
    // 先算一遍再落盘：算不出来就不写 localStorage、不跳转。
    // 之前是先 saveProfile 再 reload，非法日期（农历 31 号 / 不存在的闰月）
    // 会把脏档案写进本地，刷新时 computeChart 抛错 → 全站白屏且自己救不回来。
    if (input.mode === 'lunar') {
      // 只拿农历本身校验（以前拿农历输入去比公历结果，合法日期也会误报「已收敛到当月最后一天」）
      // 弹了「已按平月 / 已收敛」就要真的把存进去的值改掉，否则重载后表单还显示不存在的日期
      if (input.isLeapMonth && !hasLeapMonth(input.year, input.month)) {
        setFormError('这一年没有这个闰月，已按平月排盘，请核对。')
        input.isLeapMonth = false
      }
      let lunarMonth: LunarMonth | null = null
      try {
        lunarMonth = LunarMonth.fromYm(input.year, input.isLeapMonth ? -input.month : input.month)
      } catch {
        lunarMonth = null
      }
      if (lunarMonth && input.day > lunarMonth.getDayCount()) {
        setFormError('农历没有这一天，已收敛到当月最后一天，请核对。')
        input.day = lunarMonth.getDayCount()
      }
    }
    try {
      computeChart(input);
    } catch (error) {
      console.warn('[intake] 排盘失败', error);
      setFormError('这个日期排不出盘，请核对后再试。');
      return;
    }

    void bridge.send('HAPTIC', { style: 'medium' }).catch(() => undefined);
    saveProfile({ self: input, entered: true });
    // 记一下「这次重载后要落到命盘屏」：平时打开页面仍停在生辰排盘
    try { window.sessionStorage.setItem('xuanzhi:land-after-reload', '1'); } catch { /* 隐私模式忽略 */ }
    // 不先切旧屏再重载（那样会闪一下旧命盘），直接重载，落地由 H5Page 切到新命盘屏
    window.location.reload();
  };

  const zone = CITIES[cityIndex]?.zone === 'Asia/Taipei' ? 'Asia/Taipei' : 'Asia/Shanghai';
  /** 当前模式对应的日期输入值 */
  const date = mode === 'lunar' ? lunarDate : solarDate;

  /**
   * 校准结果：逐条照搬参考稿 renderCalibration 的输出顺序与文案。
   * 四柱反推模式下不适用，summary 显示「不适用」。
   */
  const calibration = useMemo(() => {
    // 四柱由所选时刻自动生成，校准同样适用（按公历日期走）
    const civilDate = mode === 'lunar' ? lunarToSolar(date, leap) : date;
    const value =
      civilDate &&
      calibrate({
        date: civilDate,
        time,
        longitude: Number(CITIES[cityIndex].value),
        zone,
        trueSolar,
        deductDst,
        earlyZi: ziRule === 'early',
      });
    if (!value || (value.gap && deductDst)) {
      return {
        summary: '待校准',
        hint: '—',
        disabled: false,
        lines: [
          {
            tag: 'p' as const,
            text: value && value.gap
              ? '该时刻落在夏令时拨快跳过的区间，请核对出生记录。若记录已是 UTC+8 标准时，请关闭扣除。'
              : mode === 'lunar'
                ? '请输入有效的农历年月日（1900–2100），并核对是否为闰月。'
                : '请输入有效的公历日期和出生时间。',
          },
        ],
      };
    }
    const daylight = !deductDst
      ? '已关闭'
      : !value.supported
        ? '不在所选地区的校验范围，未扣除'
        : value.daylight
          ? '−60 分'
          : '当时未实行，0 分';
    const solarDetail = trueSolar
      ? `${signed(value.solarMinutes)}（经度 ${signed(value.longitudeMinutes, 1)}，均时差 ${signed(value.equation, 1)}）`
      : '已关闭';
    const lines: CalLine[] = [
      {
        tag: 'strong',
        text: `${
          trueSolar ? '真太阳时（近似）' : deductDst && value.supported ? '标准时' : '输入时刻'
        }：${value.corrected}`,
      },
    ];
    if (mode === 'lunar') lines.push({ tag: 'p', text: `对应公历：${civilDate}` });
    lines.push(
      { tag: 'p', text: `历史夏令时：${daylight}` },
      { tag: 'p', text: `真太阳时修正：${solarDetail}` },
      { tag: 'p', text: `时辰：${branches[value.hourBranch]}时 · 按所选换日规则：${value.chartDate}` },
    );
    if (value.ambiguous && deductDst) {
      lines.push({ tag: 'p', text: '此时段重复，当前按夏令时处理；若记录为标准时，请关闭扣除。' });
    }
    lines.push({ tag: 'p', text: '以上校准（夏令时与真太阳时）已计入排盘时刻。' });
    return { summary: `${value.corrected.slice(11)} · ${branches[value.hourBranch]}时`, hint: `校准后 · ${branches[value.hourBranch]}时`, disabled: false, lines };
  }, [mode, date, leap, time, cityIndex, ziRule, trueSolar, deductDst, zone]);

  /** 切换排盘方式：参考稿的日期缓冲逻辑（公历↔农历互转只做一次） */
  const changeMode = (next: CalendarMode) => {
    if (next === mode) return;
    if (next === 'lunar' && !lunarDate && /^\d{4}-\d{2}-\d{2}$/.test(solarDate)) {
      const converted = solarToLunar(solarDate);
      setLunarDate(converted.date);
      setLeap(converted.leap);
    }
    if (next === 'solar' && !solarDate && /^\d{4}-\d{2}-\d{2}$/.test(lunarDate)) {
      setSolarDate(lunarToSolar(lunarDate, leap) ?? solarDate);
    }
    setMode(next);
  };

  /** 此刻：按当前时区/模式回填当前日期与时间（参考稿 btn-reset） */
  const resetToNow = () => {
    const now = zonedClock(new Date(), zone);
    if (mode === 'lunar') {
      const lunar = solarToLunar(now.date);
      setLunarDate(lunar.date);
      setLeap(lunar.leap);
    } else {
      setSolarDate(now.date);
    }
    setTime(now.time);
  };

  return (
    <section id="sec-intake" className="view-panel flex flex-col gap-gutter-sm">
      <>
      <div ref={headingRef} className="h5-intake-heading flex items-end justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">
            BAZI ASTROLABE · 生辰排盘
          </span>
          <h1 className="font-display text-display-lg-mobile text-dark-on-surface" data-design-text-token="display-lg-mobile">
            观天象，见命理
          </h1>
        </div>
        <span
          id="preview-gender-tag"
          className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-primary text-dark-primary shrink-0 whitespace-nowrap"
          data-design-text-token="label-sm"
        >
          {gender === '男' ? '乾造 · 男' : '坤造 · 女'}
        </span>
      </div>

      <div className="intro-visual">
        <div className="intro-copy">
          <span className="intro-overline">玄知国学 · 命理报告</span>
          <strong>
            先看命盘
            <br />
            再读格局
          </strong>
          <span className="intro-note">四柱 · 喜用 · 岁运</span>
        </div>
        <svg className="intro-orb" viewBox="0 0 160 160" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="intake-orb-light">
              <stop stopColor="#f7d694" />
              <stop offset="1" stopColor="#c39a5870" />
            </radialGradient>
          </defs>
          <g stroke="#d7b778" strokeOpacity=".34">
            <circle cx="80" cy="80" r="79" />
            <circle cx="80" cy="80" r="59" />
            <path d="M0 80h160M80 0v160M20 20l120 120m0-120L20 140" />
          </g>
          <circle cx="80" cy="80" r="72" stroke="#d7b778" strokeOpacity=".27" />
          <circle cx="80" cy="80" r="65" stroke="#d7b778" strokeOpacity=".55" strokeDasharray="1 3" />
          <circle cx="80" cy="80" r="54" stroke="#d7b778" strokeOpacity=".28" />
          <circle cx="80" cy="80" r="43" stroke="#d7b778" strokeOpacity=".25" strokeDasharray="2 5" />
          <path d="M80 13V26 M80 134V147 M13 80H26 M134 80H147 M32 32l9 9 M119 119l9 9 M32 128l9-9 M119 41l9-9" stroke="#d9bd83" strokeOpacity=".6" />
          <path d="M80 39 119 68 104 114 56 114 41 68Z M80 39 104 114 41 68 119 68 56 114Z" stroke="#d9bd83" strokeOpacity=".35" />
          <circle cx="80" cy="80" r="25" fill="url(#intake-orb-light)" stroke="#e9c98d" />
          <path d="M80 55 A25 25 0 0 0 80 105 A12.5 12.5 0 0 1 80 80 A12.5 12.5 0 0 0 80 55 Z" fill="#312b23" />
          <circle cx="80" cy="67.5" r="3.3" fill="#f7dc99" />
          <circle cx="80" cy="92.5" r="3.3" fill="#312b23" />
          <circle cx="80" cy="26" r="2.5" fill="#b6d7bd" />
          <circle cx="128" cy="63" r="2.5" fill="#dd997e" />
          <circle cx="110" cy="124" r="2.5" fill="#d9bb78" />
          <circle cx="50" cy="124" r="2.5" fill="#d1d5cf" />
          <circle cx="32" cy="63" r="2.5" fill="#89bdd1" />
        </svg>
      </div>

      <ZodiacPicker />
      <AdSlot slot="intake-banner" />

      <article
        data-component-id="card-intake-form"
        data-component-type="card"
        data-component-variant="outlined"
        className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md"
      >
        <div className="form-heading">
          <div>
            <span>01 / BIRTH DETAILS</span>
            <h2>填写生辰信息</h2>
          </div>
          <H5Select
            id="intake-mode-picker"
            className="form-caption"
            ariaLabel="选择排盘方式"
            compact
            options={MODE_PICKER_OPTIONS}
            value={mode}
            onChange={(value) => changeMode(value as CalendarMode)}
          />
        </div>

        <div data-component-id="tabs-horizontal" data-component-type="tabs" data-component-variant="horizontal">
          <div role="tablist" aria-label="历法录入模式" className="grid grid-cols-3 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs">
            {MODE_OPTIONS.map((option) => {
              const active = option.value === mode;
              return (
                <button
                  key={option.value}
                  role="tab"
                  id={`tab-${option.value}`}
                  type="button"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  data-mode={option.value}
                  onClick={() => changeMode(option.value as CalendarMode)}
                  className={`mode-tab py-gutter-xs px-gutter-sm rounded-sm transition-colors duration-state-change text-center ${
                    active ? 'bg-dark-primary text-dark-on-primary' : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="font-label text-label-md" data-design-text-token="label-md">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h5-intake-fields grid grid-cols-12 gap-gutter-sm items-end">
          <label data-component-id="input-field-text" data-component-type="input-field" data-component-variant="text" className="col-span-7 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              命主称谓
            </span>
            <span className="h5-intake-name">
              <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="10" cy="6" r="3" />
                <path d="M3.8 17v-1.2a4.3 4.3 0 0 1 4.3-4.3h3.8a4.3 4.3 0 0 1 4.3 4.3V17" strokeLinecap="round" />
              </svg>
              <input
                id="input-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="选填备注"
                maxLength={12}
                autoComplete="name"
                className={inputClass}
              />
            </span>
          </label>

          <div className="col-span-5 flex flex-col gap-gutter-xs">
            <span id="intake-gender-label" className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              造别
            </span>
            <div role="group" aria-labelledby="intake-gender-label" className="h5-gender-switch grid grid-cols-2 min-h-10 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs">
              {(['男', '女'] as const).map((value) => {
                const active = gender === value;
                return (
                  <button
                    key={value}
                    type="button"
                    data-gender={value}
                    aria-pressed={active}
                    onClick={() => setGender(value)}
                    className={`gender-btn rounded-sm transition-colors duration-state-change ${
                      active ? 'bg-dark-primary text-dark-on-primary' : 'text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="font-label text-label-md" data-design-text-token="label-md">
                      {value === '男' ? '乾造' : '坤造'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div id="panel-datetime" hidden={mode === 'pillars'} className="h5-intake-fields grid grid-cols-12 gap-gutter-sm items-start">
          <div className="col-span-7 flex flex-col gap-gutter-xs">
            <label htmlFor="input-date" id="date-label" className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              {mode === 'lunar' ? '农历出生日期' : '公历出生日期'}{!dateTouched && <span className="h5-default-hint">（示例：今天，请改成你的生日）</span>}
            </label>
            {mode === 'lunar' ? (
              <DatePicker
                id="input-date"
                className={`${monoInputClass} h5-field-trigger`}
                ariaLabel="农历出生日期"
                calendar="lunar"
                leap={leap}
                value={date}
                onChange={(next) => {
                  setDateTouched(true);
                  setLunarDate(next);
                  const match = /^(\d{4})-(\d{1,2})/.exec(next);
                  if (leap && match && !hasLeapMonth(Number(match[1]), Number(match[2]))) setLeap(false);
                }}
              />
            ) : (
              <DatePicker
                id="input-date"
                className={`${monoInputClass} h5-field-trigger`}
                ariaLabel="公历出生日期"
                value={date}
                onChange={(next) => { setDateTouched(true); setSolarDate(next); }}
              />
            )}
            <div id="lunar-leap-wrap" hidden={mode !== 'lunar'} className="flex items-center gap-gutter-xs pt-gutter-xs">
              <input
                id="input-leap"
                type="checkbox"
                checked={leap}
                onChange={(event) => setLeap(event.target.checked)}
                className="h5-checkbox"
              />
              <label htmlFor="input-leap" className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
                闰月出生
              </label>
            </div>
          </div>

          <div className="col-span-5 flex flex-col gap-gutter-xs">
            <label htmlFor="input-time" className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              出生时刻
            </label>
            <TimePicker
              id="input-time"
              className={`${monoInputClass} h5-field-trigger`}
              ariaLabel="出生时刻"
              value={time}
              onChange={(next) => { setDateTouched(true); setTime(next); }}
            />
            <span id="shichen-hint" className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
              {calibration.hint || '未时 (13–15点)'}
            </span>
          </div>
        </div>

        <div id="panel-reverse-pillars" hidden={mode !== 'pillars'} className="flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              四柱干支
            </span>
            <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
              由所选时刻自动生成
            </span>
          </div>
          <div className="grid grid-cols-4 gap-gutter-xs p-gutter-sm rounded-lg bg-dark-surface-container-low border border-dark-outline-variant">
            {REVERSE_PILLARS.map((pillar, idx) => (
              <label
                key={pillar.label}
                className="flex flex-col items-center gap-gutter-xs rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-xs py-gutter-sm transition-colors duration-state-change focus-within:border-dark-primary"
              >
                <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
                  {pillar.label}
                </span>
                <span
                  aria-label={`${pillar.label}干支`}
                  data-reverse-pillar={pillar.label}
                  className="w-full min-h-[30px] flex items-center justify-center text-center font-headline text-title-md tracking-[0.18em] text-dark-on-surface select-none"
                >
                  {pillarValues[idx] || '—'}
                </span>

              </label>
            ))}
          </div>
        </div>

        <div className="h5-cal-shell rounded bg-dark-surface-container-low border border-dark-outline-variant">
          <button
            id="btn-toggle-cal"
            type="button"
            aria-expanded={calOpen}
            aria-controls="cal-body"
            disabled={calibration.disabled}
            onClick={() => setCalOpen((open) => !open)}
            className="w-full px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-left"
          >
            <div className="flex items-center gap-gutter-xs">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-dark-primary" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className="font-label text-label-lg text-dark-on-surface" data-design-text-token="label-lg">
                出生时刻校准
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <span id="cal-summary" className="font-mono text-mono-sm text-dark-tertiary tabular-nums" data-design-text-token="mono-sm">
                {calibration.summary}
              </span>
              <svg
                id="cal-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                className="text-dark-on-surface-variant transition-transform duration-state-change"
                style={{ transform: calOpen ? 'rotate(180deg)' : undefined }}
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            </div>
          </button>

          <div id="cal-body" hidden={!calOpen} className="px-gutter-md pb-gutter-md pt-gutter-xs border-t border-dark-outline-variant flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="input-city" className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
                出生地点（城市参考经度）
              </label>
              <H5Select
                id="input-city"
                className={selectClass}
                ariaLabel="出生地点（城市参考经度）"
                options={CITIES.map((city) => ({ value: city.value, label: city.label }))}
                value={CITIES[cityIndex].value}
                onChange={(value) => setCityIndex(Math.max(0, CITIES.findIndex((city) => city.value === value)))}
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="input-zi-rule" className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
                子时换日规则
              </label>
              <H5Select
                id="input-zi-rule"
                className={selectClass}
                ariaLabel="子时换日规则"
                options={ZI_RULES}
                value={ziRule}
                onChange={(value) => setZiRule(value as 'late' | 'early')}
              />
            </div>

            <div className="h5-cal-options">
              <label>
                <input
                  id="toggle-true-solar"
                  type="checkbox"
                  checked={trueSolar}
                  onChange={(event) => setTrueSolar(event.target.checked)}
                  className="h5-checkbox"
                />
                <span className="font-label text-label-sm text-dark-on-surface" data-design-text-token="label-sm">
                  真太阳时修正
                </span>
              </label>
              <label>
                <input
                  id="toggle-dst"
                  type="checkbox"
                  checked={deductDst}
                  onChange={(event) => setDeductDst(event.target.checked)}
                  className="h5-checkbox"
                />
                <span className="font-label text-label-sm text-dark-on-surface" data-design-text-token="label-sm">
                  扣除历史夏令时
                </span>
              </label>
            </div>
            <div id="cal-result" className="h5-module" role="status">
              {calibration.lines.map((line, index) =>
                line.tag === 'strong' ? (
                  <strong key={index}>{line.text}</strong>
                ) : (
                  <p key={index}>{line.text}</p>
                ),
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-gutter-sm">
          <button
            id="btn-reset"
            data-component-id="button-secondary"
            data-component-type="button"
            data-component-variant="secondary"
            type="button"
            onClick={resetToNow}
            className="btn-refresh col-span-4 inline-flex items-center justify-center gap-gutter-xs min-h-[44px] rounded bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container active:scale-[0.98] transition-all duration-state-change"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" className="icon-refresh" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3v5h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-label text-label-md" data-design-text-token="label-md">
              此刻
            </span>
          </button>

          {formError && (
            <p className="h5-form-error col-span-12" role="alert">{formError}</p>
          )}
          <button
            id="btn-generate"
            data-component-id="button-with-icon"
            data-component-type="button"
            data-component-variant="with-icon"
            type="button"
            onClick={handleGenerate}
            className="col-span-8 inline-flex items-center justify-center gap-gutter-sm min-h-[44px] rounded bg-dark-primary text-dark-on-primary border border-dark-primary hover:bg-dark-primary-container active:scale-[0.98] transition-all duration-state-change"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="animate-twinkle" aria-hidden="true">
              <path d="M12 2.5L14.3 9.7L21.5 12L14.3 14.3L12 21.5L9.7 14.3L2.5 12L9.7 9.7L12 2.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="19" cy="5" r="1.2" fill="currentColor" />
            </svg>
            <span className="font-label text-label-lg" data-design-text-token="label-lg">
              开始排盘
            </span>
          </button>
        </div>

      </article>
    </>
      </section>
  );
}
