/**
 * @file web/src/h5/react/PairEntryDialog.tsx — 添加 / 编辑合盘对象（React + zod 校验）
 * @module web/h5/react
 * @why 原来合盘对象的录入是原生 DOM 对话框 + 浏览器自绘日期时间控件，和生辰排盘的交互不一致。
 *      这里改成和生辰排盘同一套控件（DatePicker / TimePicker / AppSelect）+ zod + react-hook-form 校验；
 *      由 h5-compat 通过 openPairEntryDialog() 打开，提交后回调上层保存档案并重算合盘。
 * @deps react, react-hook-form, @hookform/resolvers/zod, zod, @/components/intake/*
 * @used-by web/src/h5/react/PageShell.tsx, web/src/h5/h5-compat.ts
 */
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { hasLeapMonth } from '@/lib/bazi';
import { lunarToSolar } from '@/h5/calibration';
import type { PairBirth } from '@/h5/h5-pair-entry';
import { H5Select } from '@/h5/react/H5Select';
import { DatePicker } from '@/components/intake/date-picker';
import { TimePicker } from '@/components/intake/time-picker';

const CITIES = [
  { value: '北京市东城区', label: '北京市东城区 (116.40°E)' },
  { value: '上海市黄浦区', label: '上海市黄浦区 (121.47°E)' },
  { value: '广东省广州市', label: '广东省广州市 (113.26°E)' },
  { value: '四川省成都市', label: '四川省成都市 (104.06°E)' },
  { value: '台湾省台北市', label: '台湾省台北市 (121.56°E)' },
];

const pad = (n: number) => String(n).padStart(2, '0');

/** 今天（本地 YYYY-MM-DD），用于「不晚于今天」的校验 */
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const schema = z
  .object({
    name: z.string().trim().min(1, '请输入对方称谓').max(12, '称谓最多 12 个字'),
    gender: z.enum(['男', '女']),
    calendar: z.enum(['公历', '农历']),
    date: z.string().trim().min(1, '请选择出生日期'),
    leap: z.boolean(),
    time: z.string().regex(/^\d{1,2}:\d{1,2}$/, '请选择出生时刻'),
    place: z.string().min(1, '请选择出生地'),
  })
  .superRefine((value, ctx) => {
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.date);
    if (!match) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: '日期格式应为 YYYY-MM-DD' });
      return;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (value.calendar === '农历') {
      if (value.leap && !hasLeapMonth(year, month)) {
        ctx.addIssue({ code: 'custom', path: ['date'], message: '这一年没有这个闰月，请核对' });
        return;
      }
      const solar = lunarToSolar(value.date, value.leap);
      if (!solar) {
        ctx.addIssue({ code: 'custom', path: ['date'], message: '请输入有效的农历日期' });
        return;
      }
      if (solar > today()) ctx.addIssue({ code: 'custom', path: ['date'], message: '出生日期不能晚于今天' });
      return;
    }
    const parsed = new Date(year, month - 1, day);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: '请输入有效的公历日期' });
      return;
    }
    if (year < 1901 || year > 2099) ctx.addIssue({ code: 'custom', path: ['date'], message: '出生年份需在 1901–2099 之间' });
    else if (value.date > today()) ctx.addIssue({ code: 'custom', path: ['date'], message: '出生日期不能晚于今天' });
  });

type FormValues = z.infer<typeof schema>;

type Request = {
  current: PairBirth;
  onApply: (entry: PairBirth) => void;
};

/** 全局桥：h5-compat（纯 DOM 模块）通过事件打开这个 React 对话框 */
let pending: Request | null = null;

export function openPairEntryDialog(current: PairBirth, onApply: (entry: PairBirth) => void) {
  pending = { current, onApply };
  window.dispatchEvent(new CustomEvent('xuanzhi-pair-entry'));
}

/** 与生辰排盘同一套输入 / 下拉样式，保证跨页面组件统一 */
const inputClass =
  'w-full min-h-10 rounded bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none';
const monoInputClass = inputClass.replace('font-body text-body-md', 'font-mono text-mono-md tabular-nums');
const selectClass =
  'w-full rounded bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none';
const segWrapClass = 'grid grid-cols-2 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs';
const segBtnClass = (active: boolean) =>
  `rounded-sm py-gutter-xs px-gutter-sm transition-colors duration-state-change text-center font-label text-label-md ${
    active ? 'bg-dark-primary text-dark-on-primary' : 'text-dark-on-surface-variant hover:text-dark-on-surface'
  }`;

/**
 * 添加 / 编辑合盘对象对话框。
 *
 * @side-effects 打开时读 window 事件；提交时调用 onApply（上层保存档案并重载）
 */
export function PairEntryDialog() {
  const [request, setRequest] = useState<Request | null>(null);

  useEffect(() => {
    const onOpen = () => setRequest(pending);
    window.addEventListener('xuanzhi-pair-entry', onOpen);
    return () => window.removeEventListener('xuanzhi-pair-entry', onOpen);
  }, []);

  return request ? <DialogBody request={request} onClose={() => setRequest(null)} /> : null;
}

function DialogBody({ request, onClose }: { request: Request; onClose: () => void }) {
  const defaults: FormValues = {
    name: request.current.name,
    gender: request.current.gender,
    calendar: request.current.calendar,
    date: request.current.date,
    leap: Boolean(request.current.leap),
    time: request.current.time || '12:00',
    place: request.current.place || CITIES[0].value,
  };

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: 'onSubmit',
  });

  const calendar = watch('calendar');
  const gender = watch('gender');

  const submit = (values: FormValues) => {
    request.onApply({
      name: values.name.trim(),
      gender: values.gender,
      calendar: values.calendar,
      date: values.date.trim(),
      leap: values.calendar === '农历' && values.leap,
      time: values.time,
      place: values.place,
    });
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(6,10,16,.78)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pair-entry-title"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="w-full max-w-[380px] max-h-[86vh] overflow-y-auto rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">
            COMPAT OBJECT · 合盘对象
          </span>
          <h2 id="pair-entry-title" className="font-headline text-headline-md text-dark-on-surface" data-design-text-token="headline-md">
            添加合盘对象
          </h2>
          <p className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">
            资料保存到本机，并按真实生辰重算合盘评分。
          </p>
        </div>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">对方称谓</span>
          <input
            id="pair-input-name"
            type="text"
            maxLength={12}
            placeholder="姓名或昵称"
            autoComplete="off"
            {...register('name')}
            className={inputClass}
          />
          {errors.name ? <em id="pair-error-name" style={{ color: '#f28b82', fontSize: 12 }}>{errors.name.message}</em> : null}
        </label>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">造别</span>
            <div role="group" className={segWrapClass}>
              {(['男', '女'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  data-gender={value}
                  aria-pressed={gender === value}
                  onClick={() => setValue('gender', value, { shouldValidate: true })}
                  className={segBtnClass(gender === value)}
                >
                  {value === '男' ? '乾造' : '坤造'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">日期类型</span>
            <div role="group" className={segWrapClass}>
              {(['公历', '农历'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  data-calendar={value}
                  aria-pressed={calendar === value}
                  onClick={() => setValue('calendar', value, { shouldValidate: true })}
                  className={segBtnClass(calendar === value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-gutter-sm items-start">
          <div className="col-span-7 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">
              {calendar === '农历' ? '农历出生日期' : '公历出生日期'}
            </span>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <DatePicker
                  id="pair-input-date"
                  value={field.value}
                  onChange={field.onChange}
                  className={`${monoInputClass} h5-field-trigger`}
                  ariaLabel={calendar === '农历' ? '对方农历出生日期' : '对方公历出生日期'}
                  calendar={calendar === '农历' ? 'lunar' : 'solar'}
                  leap={Boolean(watch('leap'))}
                />
              )}
            />
          </div>
          <div className="col-span-5 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">出生时刻</span>
            <Controller
              control={control}
              name="time"
              render={({ field }) => (
                <TimePicker
                  id="pair-input-time"
                  value={field.value}
                  onChange={field.onChange}
                  className={`${monoInputClass} h5-field-trigger`}
                  ariaLabel="对方出生时刻"
                />
              )}
            />
          </div>
        </div>
        {errors.date ? <em id="pair-error-date" style={{ color: '#f28b82', fontSize: 12 }}>{errors.date.message}</em> : null}
        {errors.time ? <em style={{ color: '#f28b82', fontSize: 12 }}>{errors.time.message}</em> : null}

        {calendar === '农历' ? (
          <label className="flex items-center gap-gutter-xs">
            <input id="pair-input-leap" type="checkbox" {...register('leap')} className="h5-checkbox" />
            <span className="font-label text-label-sm text-dark-on-surface" data-design-text-token="label-sm">闰月出生</span>
          </label>
        ) : null}

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface" data-design-text-token="label-md">出生地点</span>
          <Controller
            control={control}
            name="place"
            render={({ field }) => (
              <H5Select
                id="pair-input-place"
                value={field.value}
                options={CITIES}
                onChange={field.onChange}
                className={selectClass}
                ariaLabel="对方出生地点"
              />
            )}
          />
          {errors.place ? <em style={{ color: '#f28b82', fontSize: 12 }}>{errors.place.message}</em> : null}
        </div>

        <div className="grid grid-cols-12 gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            className="col-span-4 inline-flex items-center justify-center min-h-[44px] rounded bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container active:scale-[0.98] transition-all duration-state-change font-label text-label-md"
            data-design-text-token="label-md"
          >
            取消
          </button>
          <button
            id="pair-entry-submit"
            type="submit"
            className="col-span-8 inline-flex items-center justify-center min-h-[44px] rounded bg-dark-primary text-dark-on-primary border border-dark-primary hover:bg-dark-primary-container active:scale-[0.98] transition-all duration-state-change font-label text-label-lg"
            data-design-text-token="label-lg"
          >
            生成双人合盘
          </button>
        </div>
      </form>
    </div>
  );
}
