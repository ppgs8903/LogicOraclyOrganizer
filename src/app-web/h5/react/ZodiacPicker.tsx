/**
 * @file web/src/h5/react/ZodiacPicker.tsx — 十二生肖选择（默认空状态主角）
 * @module web/h5/react
 * @why 没填生辰时不拿随机假名/今天日期冒充命主：先让用户选生肖，
 *      选中的生肖站在祥云上做首屏视觉；补了生辰后仍可改选。
 *      选择只存本机 localStorage，不联网。
 * @deps react, @/assets/zodiac/*.webp（构建期内联进单文件包）
 * @used-by web/src/h5/react/IntakeSection.tsx
 */
import { useState } from 'react';

import { bridge } from '@/bridge';

import cloud from '@/assets/zodiac/cloud.webp';
import mountains from '@/assets/zodiac/mountains.webp';
import dragon from '@/assets/zodiac/dragon.webp';
import dog from '@/assets/zodiac/dog.webp';
import goat from '@/assets/zodiac/goat.webp';
import horse from '@/assets/zodiac/horse.webp';
import monkey from '@/assets/zodiac/monkey.webp';
import ox from '@/assets/zodiac/ox.webp';
import pig from '@/assets/zodiac/pig.webp';
import rabbit from '@/assets/zodiac/rabbit.webp';
import rat from '@/assets/zodiac/rat.webp';
import rooster from '@/assets/zodiac/rooster.webp';
import snake from '@/assets/zodiac/snake.webp';
import tiger from '@/assets/zodiac/tiger.webp';

const ZODIACS = [
  { key: 'rat', name: '鼠', branch: '子', img: rat, trait: '机敏，善于先一步看见机会' },
  { key: 'ox', name: '牛', branch: '丑', img: ox, trait: '踏实，靠积累把事做成' },
  { key: 'tiger', name: '虎', branch: '寅', img: tiger, trait: '有冲劲，认准了就往前' },
  { key: 'rabbit', name: '兔', branch: '卯', img: rabbit, trait: '温和细腻，讲究分寸' },
  { key: 'dragon', name: '龙', branch: '辰', img: dragon, trait: '气场足，适合站到台前' },
  { key: 'snake', name: '蛇', branch: '巳', img: snake, trait: '沉得住气，想清楚再出手' },
  { key: 'horse', name: '马', branch: '午', img: horse, trait: '行动快，喜欢自由驰骋' },
  { key: 'goat', name: '羊', branch: '未', img: goat, trait: '重情义，审美与耐心兼备' },
  { key: 'monkey', name: '猴', branch: '申', img: monkey, trait: '脑子活，办法总比问题多' },
  { key: 'rooster', name: '鸡', branch: '酉', img: rooster, trait: '讲究秩序，眼里容不得糊弄' },
  { key: 'dog', name: '狗', branch: '戌', img: dog, trait: '忠诚可靠，认人也认理' },
  { key: 'pig', name: '猪', branch: '亥', img: pig, trait: '心宽有福，享受当下' },
] as const;

type ZodiacKey = (typeof ZODIACS)[number]['key'];

const STORAGE_KEY = 'xuanzhi.zodiac.v1';

function loadZodiac(): ZodiacKey | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return ZODIACS.some((item) => item.key === value) ? (value as ZodiacKey) : null;
  } catch {
    return null;
  }
}

/** 当前年份生肖（按立春约 2 月 4 日换年，与年柱口径一致；2026 丙午马） */
export function currentYearZodiac(now = new Date()): (typeof ZODIACS)[number] {
  const year = now.getMonth() === 0 || (now.getMonth() === 1 && now.getDate() < 4)
    ? now.getFullYear() - 1
    : now.getFullYear();
  return ZODIACS[((year - 4) % 12 + 12) % 12];
}

/**
 * 生肖 Hero + 12 格选择器。
 *
 * @returns 未选时是空云座 +「还没有你的生肖」；选中后生肖立于云上，山景作底
 * @side-effects 选择写入 localStorage（xuanzhi.zodiac.v1）
 */
export function ZodiacPicker() {
  const [selected, setSelected] = useState<ZodiacKey | null>(() => loadZodiac() ?? currentYearZodiac().key);
  const current = ZODIACS.find((item) => item.key === selected);

  const choose = (key: ZodiacKey) => {
    setSelected(key);
    void bridge.send('HAPTIC', { style: 'light' }).catch(() => undefined);
    try {
      window.localStorage.setItem(STORAGE_KEY, key);
    } catch {
      /* 隐私模式忽略 */
    }
  };

  return (
    <article className="h5-zodiac" aria-label="选择你的生肖">
      <img className="h5-zodiac-mountains" src={mountains} alt="" aria-hidden="true" draggable={false} />
      <div className="h5-zodiac-hero">
        {current ? (
          <>
            <img className="h5-zodiac-hero-img" src={current.img} alt={`属${current.name}`} draggable={false} />
            <img className="h5-zodiac-cloud" src={cloud} alt="" aria-hidden="true" draggable={false} />
            <p className="h5-zodiac-hero-name">
              属{current.name} · {current.branch}{current.key === currentYearZodiac().key ? ' · 今年生肖' : ''}
            </p>
            <p className="h5-zodiac-hero-trait">{current.trait}（娱乐向，补生辰看完整命盘）</p>
          </>
        ) : (
          <>
            <span className="h5-zodiac-empty-mark" aria-hidden="true">
              ?
            </span>
            <img className="h5-zodiac-cloud" src={cloud} alt="" aria-hidden="true" draggable={false} />
            <p className="h5-zodiac-hero-name">还没有你的生肖</p>
            <p className="h5-zodiac-hero-trait">选一个先看看，不填生辰也能逛；填了生辰再生成你的命盘。</p>
          </>
        )}
      </div>
      <div className="h5-zodiac-grid" role="group" aria-label="十二生肖">
        {ZODIACS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={item.key === selected ? 'h5-zodiac-cell is-selected' : 'h5-zodiac-cell'}
            aria-pressed={item.key === selected}
            aria-label={`属${item.name}`}
            onClick={() => choose(item.key)}
          >
            <img src={item.img} alt="" aria-hidden="true" draggable={false} loading="lazy" />
            <span>{item.name}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
