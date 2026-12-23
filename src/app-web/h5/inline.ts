// @ts-nocheck
/**
 * @file web/src/h5/inline.ts — 参考稿 index.html 里内联 <script> 的逐字搬运
 * @module web/h5
 * @why 参考稿的命盘「多屏」结构、流年格、星盘与趋势交互等大量 DOM 都是这些脚本在运行时生成的，
 *      原样执行才能和参考页完全一致的 DOM 与交互。
 * @deps 依赖 React 已渲染好的 DOM（H5Page 提交后才调用）
 * @used-by web/src/pages/H5Page.tsx
 *
 * 说明：
 *  · 参考稿第 1 段脚本是 tailwind 配置对象（globalThis.tailwind），本项目用 Tailwind v4 + 预编译
 *    工具类，不需要它，故未搬。
 *  · 生辰排盘段已 React 化（见 web/src/h5/react/IntakeSection.tsx），对应代码整段移除。
 *  · 其余脚本统一收进一个函数作用域；块之间共享变量，顺序不能调换。禁止手改，改逻辑请在 React 化阶段重写。
 * 重新生成：见 docs/task/h5-port.md「同步参考稿」一节。
 */

import { cycleYears, cycles } from './chart'
import { chartKickerText, liuyueSeries, pillarHiddenText, pillarPalaceText, pillarStars, pillarTitle, topicReadings, trendSeries } from '@/h5/facts'

export function installInline(): void {

    (function () {
      // Bottom Nav View-Switching State
      const navLinks = document.querySelectorAll('.nav-link');
      const viewPanels = document.querySelectorAll('.view-panel');
      function switchView(targetId) {
        viewPanels.forEach((panel) => {
          const isTarget = panel.id === targetId;
          panel.hidden = !isTarget;
          if (isTarget) {
            panel.classList.remove('animate-panel-in');
            void panel.offsetWidth;
            panel.classList.add('animate-panel-in');
          }
        });
        navLinks.forEach((l, index) => {
          const active = l.dataset.nav === targetId;
          l.setAttribute('aria-selected', String(active));
          if (active) l.closest('nav').style.setProperty('--nav-slot', index);
        });
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      navLinks.forEach((link) => {
        link.addEventListener('click', () => {
          switchView(link.dataset.nav);
        });
      });

      // 1. Intake Form（生辰排盘）—— 已 React 化，逻辑见 web/src/h5/react/IntakeSection.tsx
      //    （历法模式切换 / 性别 / 校准面板折叠 / 四柱反推 / 此刻重置 都在组件里实现，这里不再绑定）


      // 2. Pillar Inspector & Da Yun / Liu Nian
      // 四柱详情由真实排盘结果拼（facts.ts），选哪一柱都读当前命盘
      const pillarData = Object.fromEntries(['year', 'month', 'day', 'hour'].map((key) => [key, {
        title: pillarTitle(key),
        shensha: pillarStars(key),
        hidden: pillarHiddenText(key),
        palace: pillarPalaceText(key),
      }]));

      const pillarBtns = document.querySelectorAll('.pillar-btn');
      pillarBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          pillarBtns.forEach((b) => {
            b.setAttribute('aria-selected', 'false');
            b.classList.remove('bg-dark-surface-container', 'border-dark-primary');
            b.classList.add('bg-dark-surface-container-low', 'border-dark-outline-variant');
          });
          btn.setAttribute('aria-selected', 'true');
          btn.classList.remove('bg-dark-surface-container-low', 'border-dark-outline-variant');
          btn.classList.add('bg-dark-surface-container', 'border-dark-primary');

          const info = pillarData[btn.dataset.pillar];
          if (info) {
            document.getElementById('pd-title').textContent = info.title;
            document.getElementById('pd-shensha').textContent = info.shensha;
            document.getElementById('pd-hidden').textContent = info.hidden;
            document.getElementById('pd-palace').textContent = info.palace;
          }
        });
      });

      // 大运分段与每段的十年流年，全部按真实起运生成（facts/cycles）
      const dayunData = cycles.map((cycle, i) => ({
        range: `${cycle.start}–${cycle.end}`,
        note: `${cycle.gz}大运 · ${cycle.ganGod} · ${cycle.score}分`,
        years: (cycleYears[i] ?? []).map((item) => `${item.year} ${item.gz}`),
      }));

      const dyBtns = document.querySelectorAll('.dy-btn');
      const liunianGrid = document.getElementById('liunian-grid');
      const dayunRangeLabel = document.getElementById('dayun-range-label');

      function renderDayun(idx) {
        const d = dayunData[idx];
        if (!d) return;
        dayunRangeLabel.textContent = d.range;
        liunianGrid.innerHTML = d.years.map((item) => {
          const [yr, gz] = item.split(' ');
          const isCurrent = Number(yr) === new Date().getFullYear();
          return `
            <button type="button" class="ln-btn rounded-sm ${isCurrent ? 'bg-dark-surface-container border-dark-primary' : 'bg-dark-surface-container-low border-dark-outline-variant'} border p-gutter-xs flex flex-col items-center gap-gutter-xs text-center transition-colors duration-state-change">
              <span class="font-mono text-mono-sm ${isCurrent ? 'text-dark-primary' : 'text-dark-on-surface-variant'} tabular-nums" data-design-text-token="mono-sm">${yr}</span>
              <span class="font-title text-title-md ${isCurrent ? 'text-dark-primary' : 'text-dark-on-surface'}" data-design-text-token="title-md">${gz}</span>
            </button>
          `;
        }).join('');

        liunianGrid.querySelectorAll('.ln-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            liunianGrid.querySelectorAll('.ln-btn').forEach((b) => {
              b.classList.remove('bg-dark-surface-container', 'border-dark-primary');
              b.classList.add('bg-dark-surface-container-low', 'border-dark-outline-variant');
            });
            btn.classList.remove('bg-dark-surface-container-low', 'border-dark-outline-variant');
            btn.classList.add('bg-dark-surface-container', 'border-dark-primary');
          });
        });
      }

      dyBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          dyBtns.forEach((b) => {
            b.setAttribute('aria-selected', 'false');
            b.classList.remove('bg-dark-surface-container', 'border-dark-primary');
            b.classList.add('bg-dark-surface-container-low', 'border-dark-outline-variant');
            b.querySelectorAll('span').forEach((s, idx) => {
              s.classList.remove('text-dark-primary');
              s.classList.add(idx === 1 ? 'text-dark-on-surface' : 'text-dark-on-surface-variant');
            });
          });
          btn.setAttribute('aria-selected', 'true');
          btn.classList.remove('bg-dark-surface-container-low', 'border-dark-outline-variant');
          btn.classList.add('bg-dark-surface-container', 'border-dark-primary');
          btn.querySelectorAll('span').forEach((s) => {
            s.classList.remove('text-dark-on-surface', 'text-dark-on-surface-variant');
            s.classList.add('text-dark-primary');
          });
          renderDayun(parseInt(btn.dataset.dy, 10));
        });
      });
      renderDayun(Math.max(0, cycles.findIndex((item) => item.current)));

      // 3. Domain Readings Logic
      // 五个专题的文案由真实命盘生成（facts.topicReadings）
      const readings = topicReadings();

      const topicTabs = document.querySelectorAll('.topic-tab');
      topicTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          topicTabs.forEach((t) => {
            t.setAttribute('aria-selected', 'false');
            t.classList.remove('bg-dark-primary', 'text-dark-on-primary');
            t.classList.add('text-dark-on-surface-variant');
          });
          tab.setAttribute('aria-selected', 'true');
          tab.classList.add('bg-dark-primary', 'text-dark-on-primary');
          tab.classList.remove('text-dark-on-surface-variant');

          const item = readings[tab.dataset.topic];
          if (item) {
            document.getElementById('topic-title').textContent = item.title;
            document.getElementById('topic-basis').textContent = item.basis;
            document.getElementById('topic-summary').textContent = item.summary;
            document.getElementById('topic-strength').textContent = item.strength;
            document.getElementById('topic-advice').textContent = item.advice;
          }
        });
      });
      // 4. Compatibility Logic 已 React 化（h5-compat.ts / CompatSection.tsx），旧 DOM 监听已移除

      // 5. Trend Chart & Liu Yue Logic
      // 趋势屏的十年与四维分数，全部按真实流年生成
      const trend = trendSeries();
      const years = trend.years;
      const scoresByDim = trend.scoresByDim;

      let currentDim = 'overall';
      // 默认选中今年的那格（列表按真实年份生成，可能不在第一屏）
      const thisYearIdx = years.findIndex((item) => Number(item.yr) === new Date().getFullYear());
      let currentYearIdx = thisYearIdx >= 0 ? thisYearIdx : 0;
      const trendAxis = document.getElementById('trend-axis');
      trendAxis.innerHTML = years.map((y, i) => `
        <button type="button" data-yidx="${i}" class="yr-axis-btn" aria-label="${y.yr}年 ${y.gz}">
          <span>${y.yr}</span><strong>${y.gz}</strong>
        </button>`).join('');
      trendAxis.addEventListener('click', e => {
        const button = e.target.closest('.yr-axis-btn');
        if (!button) return;
        currentYearIdx = Number(button.dataset.yidx);
        renderTrend();
      });

      function renderTrend() {
        const dimData = scoresByDim[currentDim];
        // 没有流年数据（档案排不出盘、或算命盘被兜底成空档）就直接不画：
        // 之前这里会去取 pts[currentYearIdx].x，数组空时抛 TypeError → 整页白屏
        if (!dimData || !years.length || !dimData.scores.length) return;
        if (import.meta.env.DEV) {
          (window as unknown as Record<string, unknown>).__TREND_LEN__ = { years: years.length, scores: dimData.scores.length, idx: currentYearIdx };
        }
        document.getElementById('trend-peak-badge').textContent = dimData.badge;

        const pts = dimData.scores.map((s, i) => ({
          x: 18 + i * (284 / (years.length - 1)),
          y: 116 - ((s - 40) / 60) * 92,
          s,
          i
        }));

        const lineD = pts.map((p, i) => {
          if (!i) return `M${p.x},${p.y}`;
          const previous = pts[i - 1], middle = (previous.x + p.x) / 2;
          return `C${middle},${previous.y} ${middle},${p.y} ${p.x},${p.y}`;
        }).join(' ');
        const areaD = `${lineD} L${pts[pts.length - 1].x},116 L${pts[0].x},116 Z`;

        document.getElementById('trend-line').setAttribute('d', lineD);
        document.getElementById('trend-area').setAttribute('d', areaD);
        const selected = pts[currentYearIdx] ?? pts[pts.length - 1];
        document.getElementById('trend-guide').setAttribute('d', `M${selected.x} ${selected.y}V116`);
        // 刻度只取真实存在的点：之前写死 [0,2,4,6,末位]，一旦点数 < 7（流年少于 7 年）
        // 就会读到 pts[6].x → undefined.x → 整页白屏
        const tickIndexes = Array.from(new Set([0, 2, 4, 6, pts.length - 1]))
          .filter(i => i >= 0 && i < pts.length);
        document.getElementById('trend-ticks').innerHTML = tickIndexes.map(i => {
          const anchor = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
          return `<text x="${pts[i].x}" y="140" text-anchor="${anchor}">${years[i]?.yr ?? ''}</text>`;
        }).join('');

        document.getElementById('trend-dots').innerHTML = pts.map((p) => {
          const active = p.i === currentYearIdx;
          return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${active ? 5 : 3}" class="${active ? 'fill-dark-primary stroke-dark-background' : 'fill-dark-surface-container stroke-dark-primary'}" stroke-width="1.5"/>`;
        }).join('');

        trendAxis.querySelectorAll('.yr-axis-btn').forEach((btn, i) =>
          btn.setAttribute('aria-pressed', String(i === currentYearIdx)));

        const y = years[currentYearIdx] ?? years[years.length - 1];
        // 流月跟着选中的流年换年（流月干支由流年干五虎遁决定，不是写死今年）
        if (typeof syncMonthsForYear === 'function') syncMonthsForYear(Number(y.yr));
        const score = dimData.scores[currentYearIdx] ?? dimData.scores[dimData.scores.length - 1] ?? 0;
        document.getElementById('selected-year-title').textContent = `${y.yr} ${y.gz}年`;
        document.getElementById('selected-year-gz').textContent = y.tenGod;
        document.getElementById('selected-year-score').textContent = `${score} 分`;
        document.getElementById('ln-gain').textContent = y.gain;
      }

      document.querySelectorAll('.dim-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.dim-tab').forEach((t) => {
            t.setAttribute('aria-selected', 'false');
            t.classList.remove('bg-dark-primary', 'text-dark-on-primary');
            t.classList.add('text-dark-on-surface-variant');
          });
          tab.setAttribute('aria-selected', 'true');
          tab.classList.add('bg-dark-primary', 'text-dark-on-primary');
          tab.classList.remove('text-dark-on-surface-variant');
          currentDim = tab.dataset.dim;
          renderTrend();
        });
      });

      // 十二流月：取 bazi.liuyueOfYear 的真实流月（干支/十神/分数都随命盘与流年变），不再写死
      let months = liuyueSeries();
      let monthsYear = new Date().getFullYear();

      // 默认选中当前公历月对应的那个节气月；对不上就落正月
      const currentGregorianMonth = new Date().getMonth() + 1;
      let currentMonthIdx = Math.max(0, months.findIndex(item => item.month === currentGregorianMonth));
      const monthPicker = document.getElementById('trend-month-picker');
      months.forEach((item, i) => monthPicker.add(new Option(`${item.m}月 · ${item.gz}`, String(i))));
      monthPicker.value = String(currentMonthIdx);
      monthPicker.addEventListener('change', () => {
        currentMonthIdx = Number(monthPicker.value);
        renderMonths();
      });

      /** 切流年时重算这一年十二流月：重建下拉、选中该年正月（今年则落在当前月） */
      function syncMonthsForYear(year: number) {
        if (!year || year === monthsYear) return;
        monthsYear = year;
        months = liuyueSeries(year);
        monthPicker.innerHTML = '';
        months.forEach((item, i) => monthPicker.add(new Option(`${item.m}月 · ${item.gz}`, String(i))));
        currentMonthIdx = year === new Date().getFullYear()
          ? Math.max(0, months.findIndex(item => item.month === new Date().getMonth() + 1))
          : 0;
        monthPicker.value = String(currentMonthIdx);
        renderMonths();
      }
      function renderMonths() {
        if (!months.length) return;
        const liuyueBars = document.getElementById('liuyue-bars');
        liuyueBars.setAttribute('aria-label', `十二流月评分：${months.map(item => `${item.m}月 ${item.score}分`).join('，')}`);
        liuyueBars.innerHTML = months.map((item, idx) => {
          const active = idx === currentMonthIdx;
          // 真实流月分可低到 20 分，必须夹住下限，否则柱子高度会算成负数
          const hPct = Math.max(8, Math.min(100, Math.round(((item.score - 20) / 75) * 60 + 25)));
          return `
            <span class="h5-trend-month-column${active ? ' is-selected' : ''}" aria-hidden="true">
              <i style="height:${hPct}%"></i><span>${item.m}</span>
            </span>
          `;
        }).join('');

        const cur = months[currentMonthIdx] ?? months[0];
        document.getElementById('ly-selected-tag').textContent = `${cur.m}月 · ${cur.gz}`;
        document.getElementById('ly-score').textContent = `${cur.score}分`;
        const noteEl = document.getElementById('ly-note');
        if (noteEl) noteEl.textContent = cur.note;
      }

      renderTrend();
      renderMonths();
    })();
  

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  // 内容切换时只重播当前文本区域，不改动原有业务数据。
  const swapTargets = ['pd-title','pd-shensha','pd-hidden','pd-palace','topic-title','topic-summary','topic-strength','topic-advice','selected-year-title','selected-year-gz','selected-year-score','ln-gain','ln-caution','ly-note','ly-score'];
  const observer = new MutationObserver((records) => {
    const changed = new Set(records.map(r => r.target));
    swapTargets.forEach(id => {
      const el = document.getElementById(id);
      if (el && changed.has(el)) {
        el.classList.remove('motion-swap');
        void el.offsetWidth;
        el.classList.add('motion-swap');
      }
    });
  });
  swapTargets.forEach(id => { const el = document.getElementById(id); if (el) observer.observe(el, {childList:true, characterData:true, subtree:true}); });

  // SVG 趋势曲线每次重绘时重新执行描线动画。
  const trendLine = document.getElementById('trend-line');
  if (trendLine) {
    const redraw = new MutationObserver(() => {
      trendLine.style.animation = 'none';
      void trendLine.getBoundingClientRect();
      trendLine.style.animation = '';
    });
    redraw.observe(trendLine, {attributes:true, attributeFilter:['d']});
  }

  // 轻量触感反馈：仅对按钮添加小范围金色涟漪，不阻断原有点击逻辑。
  document.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const rect = target.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'motion-ripple';
    ripple.style.left = `${Math.max(0, Math.min(rect.width - 18, event.clientX - rect.left - 9))}px`;
    ripple.style.top = `${Math.max(0, Math.min(rect.height - 18, event.clientY - rect.top - 9))}px`;
    target.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), {once:true});
  }, {passive:true});


})();

(function(){
 const section=document.getElementById('sec-chart');
 const heading=section.querySelector(':scope > div:first-child');
 const title=heading.querySelector('h2'),kicker=heading.querySelector('.font-mono'),tag=heading.querySelector('.chart-qiyun');
 // 交付版调整：太极星盘整屏（星盘）挪到第一位并改名「守护」，其余三屏顺序不变
 const items=[document.getElementById('cosmic-chart'),section.querySelector('[data-component-id="card-natal-matrix"]'),section.querySelector('[data-component-id="card-wuxing-viz"]'),section.querySelector('[data-component-id="card-dayun-timeline"]')];
 const ids=['sky','natal','elements','fortune'],labels=['守护','四柱','五行喜用','大运流年'],counts=['7宿','4柱','5行','8步'];
 const tabs=document.createElement('div');tabs.className='chart-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','命盘详情页面');
 ids.forEach((id,i)=>{let item=items[i];item.dataset.chartScreen=id;item.id=item.id||'chart-screen-'+id;const button=document.createElement('button');button.type='button';button.innerHTML=`<span>${labels[i]}</span><span class="chart-tab-count">${counts[i]}</span>`;button.setAttribute('role','tab');button.setAttribute('aria-controls',item.id);button.setAttribute('aria-selected',String(i===0));button.addEventListener('click',()=>activate(i));tabs.appendChild(button)});
 const sideSlot=heading.parentElement?.querySelector('.chart-side-tabs');
 if(sideSlot)sideSlot.appendChild(tabs);else heading.insertAdjacentElement('afterend',tabs);
 function activate(n){items.forEach((el,i)=>el.hidden=i!==n);[...tabs.children].forEach((el,i)=>{el.setAttribute('aria-selected',String(i===n));el.tabIndex=i===n?0:-1;});title.textContent='命盘详情';kicker.textContent=chartKickerText();if(tag)tag.style.display=n===1?'':'none';}
 items.forEach((el,i)=>el.hidden=i!==0);
 // 首屏状态要和 activate() 一致（页头那枚印章只在「四柱」显示），否则默认落在「守护」时它会挂着
 activate(0);
 const sky=items[0];
 sky.querySelector('.cosmic-heading-copy > span:nth-child(2)').textContent='星轨流转 · 四象二十八宿';
 const el=items[2],summary=el.firstElementChild;summary.firstElementChild.textContent='五行喜忌';
 const graph=el.querySelector('svg');
 graph.setAttribute('viewBox','0 0 180 180');graph.innerHTML=`<defs><filter id="wuxing-soft" x="-130%" y="-130%" width="360%" height="360%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><marker id="flow-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5Z" fill="#e2be78"/></marker></defs>
 <g fill="none" stroke="#e5c07a" stroke-width="1" stroke-opacity=".75"><path d="M90 21 L153 68 L129 143 L51 143 L27 68 Z"/><path d="M90 21 L129 143 L27 68 L153 68 L51 143 Z"/></g><path d="M30 55 Q42 28 65 25 M105 27 Q137 31 147 52 M149 86 Q145 119 136 126 M113 151 Q82 166 59 151 M38 125 Q20 103 24 87" fill="none" stroke="#86bec4" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 4"/>
 <g font-family="serif" text-anchor="middle" dominant-baseline="central" font-size="15"><circle cx="90" cy="21" r="15" fill="#285e4d" stroke="#a6f0c9" filter="url(#wuxing-soft)"/><text x="90" y="22" fill="#d1ffe3">木</text><circle cx="153" cy="68" r="15" fill="#773732" stroke="#ff9b85" filter="url(#wuxing-soft)"/><text x="153" y="69" fill="#ffb7a8">火</text><circle cx="129" cy="143" r="15" fill="#7b5925" stroke="#ffdf88" filter="url(#wuxing-soft)"/><text x="129" y="144" fill="#ffe7a0">土</text><circle cx="51" cy="143" r="15" fill="#405d66" stroke="#ccecf2" filter="url(#wuxing-soft)"/><text x="51" y="144" fill="#e4f7f7">金</text><circle cx="27" cy="68" r="15" fill="#275a76" stroke="#9cdbff" filter="url(#wuxing-soft)"/><text x="27" y="69" fill="#c0e9ff">水</text></g>`;
 const note=document.createElement('p');note.className='element-explain';note.textContent='五行连线展示相生相克关系；右侧为当前命盘的五行能量占比。';el.appendChild(note);
 const strip=document.getElementById('dayun-strip');strip.insertAdjacentHTML('afterbegin','<svg class="fortune-line" viewBox="0 0 420 72" aria-hidden="true"><defs><filter id="fortune-glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="M35 53 C80 55 125 56 175 43 S260 23 315 18 S365 13 385 13" fill="none" stroke="#e6bf77" stroke-width="1.4" filter="url(#fortune-glow)"/></svg>');
 strip.querySelectorAll('.dy-btn').forEach((b,i)=>b.style.setProperty('--rise',(i * 5)+'px'));
 const n=document.getElementById('transit-note');if(n&&n.parentElement)n.parentElement.id='transit-note-wrapper';
 const grid=document.getElementById('liunian-grid');grid.addEventListener('click',function(e){const selected=e.target.closest('.ln-btn');if(!selected)return;grid.querySelectorAll('.ln-btn').forEach(b=>b.setAttribute('aria-pressed',String(b===selected)));});
})();

(function(){
 const section=document.getElementById('sec-chart'),heading=section.querySelector(':scope > div:first-child');
 const menu=document.createElement('button');menu.type='button';menu.className='chart-view-menu';menu.setAttribute('aria-label','切换命盘页面');menu.setAttribute('aria-expanded','false');menu.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';heading.appendChild(menu);
 menu.addEventListener('click',()=>{const open=document.body.classList.toggle('show-five-tabs');menu.setAttribute('aria-expanded',String(open));});
 function sync(){document.body.classList.remove('focus-five','show-five-tabs');menu.setAttribute('aria-expanded','false');}
 document.addEventListener('click',e=>{if(e.target.closest('.chart-tabs button')){document.body.classList.remove('show-five-tabs');menu.setAttribute('aria-expanded','false');}if(e.target.closest('.chart-tabs button, .nav-link'))sync();});
 const isPc=document.body.classList.contains('pc-console');
 const seg=location.pathname.split('/').filter(Boolean).pop();
 const navId=isPc&&['intake','chart','reading','compat','trend'].includes(seg??'')?`sec-${seg}`:(isPc?'sec-chart':'sec-intake');
 document.querySelector(`[data-nav="${navId}"]`).click();
 if(navId==='sec-chart')section.querySelector('.chart-tabs button:nth-child(3)').click();
 sync();
})();



(()=>{
const svg=document.querySelector('#cosmic-chart .celestial-wheel'),NS='http://www.w3.org/2000/svg';if(!svg)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const elem=(tag,attrs={})=>{const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));return node;};
const defs=svg.querySelector('defs');
defs.insertAdjacentHTML('beforeend',`<radialGradient id="nebula-sky"><stop stop-color="#103858"/><stop offset=".46" stop-color="#081c35"/><stop offset=".78" stop-color="#030e22"/><stop offset="1" stop-color="#061428"/></radialGradient>
<radialGradient id="nebula-blue"><stop stop-color="#007bd6" stop-opacity=".40"/><stop offset="1" stop-color="#003b9c" stop-opacity="0"/></radialGradient>
<radialGradient id="nebula-gold"><stop stop-color="#d9a33e" stop-opacity=".25"/><stop offset="1" stop-color="#ad6a1c" stop-opacity="0"/></radialGradient>
<radialGradient id="orbwood"><stop stop-color="#48ffd0" stop-opacity=".9"/><stop offset=".35" stop-color="#00ea9c" stop-opacity=".48"/><stop offset="1" stop-color="#00e99c" stop-opacity="0"/></radialGradient>
<radialGradient id="orbfire"><stop stop-color="#ff9d65" stop-opacity=".95"/><stop offset=".35" stop-color="#ff302e" stop-opacity=".58"/><stop offset="1" stop-color="#ff2118" stop-opacity="0"/></radialGradient>
<radialGradient id="orbearth"><stop stop-color="#fff08d" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb300" stop-opacity=".55"/><stop offset="1" stop-color="#ff9c00" stop-opacity="0"/></radialGradient>
<radialGradient id="orbmetal"><stop stop-color="#d8ffff" stop-opacity=".95"/><stop offset=".35" stop-color="#71d7ff" stop-opacity=".50"/><stop offset="1" stop-color="#319bea" stop-opacity="0"/></radialGradient>
<radialGradient id="orbwater"><stop stop-color="#a4f3ff" stop-opacity=".95"/><stop offset=".35" stop-color="#00a9ff" stop-opacity=".55"/><stop offset="1" stop-color="#007df4" stop-opacity="0"/></radialGradient>
<filter id="sky-glow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="rimshine" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6ce76"/><stop offset=".3" stop-color="#fff1ba"/><stop offset=".55" stop-color="#a96e19"/><stop offset=".8" stop-color="#ffe29a"/><stop offset="1" stop-color="#bb831f"/></linearGradient>
<marker id="sky-gold-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ffdc81"/></marker><marker id="sky-blue-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#69dcff"/></marker>`);
svg.setAttribute('aria-label','东方星象命盘意象：八卦、二十八宿、五行和太极。');
const base=svg.querySelector(':scope > circle');base.setAttribute('fill','url(#nebula-sky)');
const background=elem('g',{'aria-hidden':'true','pointer-events':'none'});background.innerHTML='<circle cx="78" cy="269" r="95" fill="url(#nebula-blue)"/><circle cx="280" cy="65" r="85" fill="url(#nebula-blue)"/><circle cx="180" cy="180" r="92" fill="url(#nebula-gold)"/>';
let seed=4291;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<175;i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*173,x=180+Math.cos(a)*r,y=180+Math.sin(a)*r;const star=elem('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:(.3+random()*.75).toFixed(2),fill:i%5===0?'#ffcf76':'#b6e8ff',opacity:(.2+random()*.55).toFixed(2)});if(i%11===0)star.setAttribute('class','star-glint');background.appendChild(star);}
svg.insertBefore(background,base.nextSibling);
const ring=svg.querySelector(':scope > g[stroke="#e4bd6d"]');ring.setAttribute('stroke','#f8d282');ring.querySelectorAll('circle').forEach((circle,i)=>{circle.setAttribute('stroke-opacity',i<3?'.82':'.72');circle.setAttribute('stroke-width',i===1?'1.65':i===3?'1.15':'.75')});
const embellish=elem('g',{'aria-hidden':'true','pointer-events':'none'});embellish.innerHTML='<circle cx="180" cy="180" r="165.5" fill="none" stroke="#ffcf6e" stroke-width="1" opacity=".4" filter="url(#sky-glow)"/><circle cx="180" cy="180" r="141.5" fill="none" stroke="#ffdb8b" stroke-width=".9"/><circle cx="180" cy="180" r="116.5" fill="none" stroke="#ffda8e" stroke-width="1.4" opacity=".85"/><circle cx="180" cy="180" r="111.8" fill="none" stroke="#f0c979" stroke-width=".45" opacity=".55"/>';
for(let i=0;i<28;i++){const a=(-90+i*360/28)*Math.PI/180;let x1=180+116*Math.cos(a),y1=180+116*Math.sin(a),x2=180+141*Math.cos(a),y2=180+141*Math.sin(a);embellish.appendChild(elem('line',{x1:x1.toFixed(2),y1:y1.toFixed(2),x2:x2.toFixed(2),y2:y2.toFixed(2),stroke:'#e7bd6e','stroke-width':'.45',opacity:'.55'}));}
for(let i=0;i<8;i++){const a=(-90+i*45)*Math.PI/180, x=180+164*Math.cos(a),y=180+164*Math.sin(a);const g=elem('g',{class:'star-glint',transform:`translate(${x.toFixed(2)} ${y.toFixed(2)})`,fill:'#ffe4a4',filter:'url(#sky-glow)'});g.innerHTML='<path d="M0 -5L.8 -1 5 0 .8 1 0 5 -.8 1 -5 0 -.8 -1Z"/><circle r="1.3"/>';embellish.appendChild(g);}
svg.insertBefore(embellish,svg.querySelector('#mansion-dots'));
const orbit=elem('g',{class:'celestial-orbit','aria-hidden':'true','pointer-events':'none'});orbit.innerHTML='<circle cx="180" cy="180" r="168" fill="none" stroke="#ffcb70" stroke-width="1.5" stroke-dasharray="9 170 4 180" filter="url(#sky-glow)"/><circle cx="180" cy="180" r="144.5" fill="none" stroke="#f4bd61" stroke-width=".7" stroke-dasharray="3 72 5 139"/>';svg.insertBefore(orbit,svg.querySelector('#mansion-dots'));
const labels=svg.querySelector(':scope > g[font-family="serif"]');[...labels.querySelectorAll('text')].forEach((t,i)=>{t.setAttribute('font-size',i<8?'15':'9.2');t.setAttribute('fill',i<8?'#ffde93':'#f1c87e');if(i<8)t.setAttribute('font-weight','600');});
const old=svg.querySelector(':scope > g[stroke="#ebc777"]');if(old)old.remove();
const nodes={木:[180,105],火:[251,157],土:[224,241],金:[136,241],水:[109,157]};const pairs=[['木','火',1],['火','土',1],['土','金',1],['金','水',1],['水','木',1],['木','土',0],['土','水',0],['水','火',0],['火','金',0],['金','木',0]];
const flow=elem('g',{'aria-hidden':'true','pointer-events':'none',filter:'url(#sky-glow)'});
pairs.forEach(([a,b,gold],i)=>{const [x1,y1]=nodes[a],[x2,y2]=nodes[b],dist=Math.hypot(x2-x1,y2-y1),u=(x2-x1)/dist,v=(y2-y1)/dist;const path=`M${(x1+u*21).toFixed(1)},${(y1+v*21).toFixed(1)} L${(x2-u*24).toFixed(1)},${(y2-v*24).toFixed(1)}`;const stroke=gold?'#ffcc66':'#63d7fb';flow.appendChild(elem('path',{d:path,fill:'none',stroke,'stroke-width':gold?'1.15':'.9','stroke-opacity':gold?'.88':'.72','marker-end':gold?'url(#sky-gold-arrow)':'url(#sky-blue-arrow)','data-sky-link':a+'→'+b}));if(!reduced){const dot=elem('circle',{r:'1.7',fill:gold?'#fff4c2':'#d5faff','data-sky-flow':a+'→'+b});dot.appendChild(elem('animateMotion',{path,dur:(3.9+i*.27)+'s',begin:(-i*.57)+'s',repeatCount:'indefinite'}));flow.appendChild(dot)}});
const nodeGroup=svg.querySelector('.element-nodes');svg.insertBefore(flow,nodeGroup);
const halos=elem('g',{'aria-hidden':'true','pointer-events':'none'});const ids={木:'orbwood',火:'orbfire',土:'orbearth',金:'orbmetal',水:'orbwater'};Object.entries(nodes).forEach(([name,[x,y]])=>{const wrap=elem('g',{class:'sky-halo'}),h=elem('circle',{cx:x,cy:y,r:'37',fill:`url(#${ids[name]})`,'data-sky-halo':name});wrap.appendChild(h);halos.appendChild(wrap)});svg.insertBefore(halos,nodeGroup);
const colors={木:['#00bd84','#a8ffe5'],火:['#f02d27','#ffd1ad'],土:['#efa900','#fff0a0'],金:['#68bdd7','#e0ffff'],水:['#068ae6','#b1efff']};const names=['木','火','土','金','水'];
[...nodeGroup.children].forEach((n,i)=>{const name=names[Math.floor(i/2)],c=colors[name];if(n.tagName.toLowerCase()==='circle'){n.setAttribute('r','18');n.setAttribute('fill',c[0]);n.setAttribute('stroke',c[1]);n.setAttribute('stroke-width','1.6');n.setAttribute('filter','url(#sky-glow)');}else{n.setAttribute('font-size','21');n.setAttribute('font-family','system-ui, sans-serif');n.setAttribute('font-weight','600');n.setAttribute('fill','#fff');}});
const center=svg.querySelector('.taiji-mark');const centerRing=elem('g',{class:'celestial-center-ring','aria-hidden':'true','pointer-events':'none'});centerRing.innerHTML='<circle cx="180" cy="180" r="29" fill="none" stroke="#ffe09b" stroke-width=".7" stroke-dasharray="16 4 2 5" opacity=".8"/><circle cx="180" cy="180" r="33" fill="none" stroke="#ffbd55" stroke-width=".7" stroke-dasharray="4 10 2 11" opacity=".45"/>';svg.insertBefore(centerRing,center);
const rows=[...document.querySelectorAll('[data-chart-screen="elements"] > div:nth-child(2) > div:nth-child(2) > div')];function light(){const values=rows.map(row=>parseFloat(row.querySelector('span:last-child')?.textContent)||0),max=Math.max(...values,1);names.forEach((name,i)=>{const el=halos.querySelector('[data-sky-halo="'+name+'"]');el.style.opacity=(.12+.88*values[i]/max).toFixed(3);el.dataset.value=values[i]})}rows.forEach(row=>new MutationObserver(light).observe(row.querySelector('span:last-child'),{childList:true,characterData:true,subtree:true}));light();
// Open directly on the updated sky page, without disabling any other screen.
document.querySelector('.chart-tabs button:first-child').click();
})();

(()=>{
 const strip=document.getElementById('dayun-strip'),line=strip.querySelector('.fortune-line');line.setAttribute('viewBox','0 0 432 132');line.innerHTML='<defs><linearGradient id="fortune-path-gradient" x1="0" x2="1"><stop stop-color="#a77f3e"/><stop offset=".48" stop-color="#ffdf95"/><stop offset="1" stop-color="#b88a4b"/></linearGradient><filter id="fortune-path-glow" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="M36 110 C60 110 85 112 108 110 S157 107 180 104 S228 100 252 98 S301 95 324 93 S373 90 396 90" fill="none" stroke="url(#fortune-path-gradient)" stroke-width="1.6" filter="url(#fortune-path-glow)"/>';
 const buttons=[...strip.querySelectorAll('.dy-btn')];buttons.forEach((b,i)=>b.style.setProperty('--cy', String(110 - i * 3)));
 const grid=document.getElementById('liunian-grid'),range=document.getElementById('dayun-range-label');const yh=document.createElement('div');yh.className='fortune-years-head';yh.innerHTML='<div><strong>流年</strong> <small class="range-copy"></small></div><span class="selected-label" aria-live="polite"></span>';grid.before(yh);
 const info=document.createElement('div');info.className='fortune-selection';info.setAttribute('aria-live','polite');info.innerHTML='<strong></strong><span>此年份的详细解读待接入</span>';document.getElementById('transit-note-wrapper').after(info);
 const current=String(new Date().getFullYear());
 function updateYear(btn){const years=[...grid.querySelectorAll('.ln-btn')];if(!years.length)return;btn=btn||years.find(b=>b.firstElementChild?.textContent.trim()===current)||years[0];years.forEach(b=>{const selected=b===btn;b.setAttribute('aria-pressed',String(selected));b.classList.toggle('border-dark-primary',selected);b.classList.toggle('bg-dark-surface-container',selected);b.classList.toggle('bg-dark-surface-container-low',!selected);b.classList.toggle('border-dark-outline-variant',!selected);b.querySelector('.year-now')?.remove();if(b.firstElementChild.textContent.trim()===current){const mark=document.createElement('small');mark.className='year-now';mark.textContent='当年';b.appendChild(mark);}});const year=btn.firstElementChild.textContent.trim(),gz=btn.children[1].textContent.trim();yh.querySelector('.range-copy').textContent=range.textContent;yh.querySelector('.selected-label').textContent='已选 '+year;info.querySelector('strong').textContent=year+' · '+gz;}
 grid.addEventListener('click',e=>{const b=e.target.closest('.ln-btn');if(b)updateYear(b)});buttons.forEach(b=>b.addEventListener('click',()=>updateYear()));updateYear();
})();

}
