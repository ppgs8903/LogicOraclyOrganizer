/**
 * @file web/src/h5/h5-trend-months.ts — 让「十二流月强弱」的柱子可点选
 * @module web/h5
 * @why 参考稿 code (3)/(4) 把趋势卡重写后，流月切换只剩一个下拉（#trend-month-picker），
 *      下面那排柱子是 `<span aria-hidden="true">` 纯装饰，点上去没有任何反应。
 *      用户要求柱子点了要能切换（老版本 code/ 里就是 .ly-bar-btn 按钮，可以直接点）。
 *
 *      做法：不动参考稿的柱子 DOM 结构，只把点击/键盘事件代理到外层的 #liuyue-bars，
 *      转发成「改 select.value + 派发 change」——切换逻辑仍归参考稿那段内联脚本所有，
 *      这里只补一层输入通道，所以配色、分数、文案、is-selected 高亮全部保持脚本原有行为。
 *
 * @deps 依赖 inline.ts 已经生成好的 #liuyue-bars 与 #trend-month-picker（必须在它之后调用）
 * @used-by web/src/pages/H5Page.tsx
 *
 * @side-effects 给柱子加 role/tabindex/aria-pressed/data-month，并监听容器上的事件
 */

/** 让柱子可点选；重复调用安全（事件挂在容器上，不会重复绑定）。 */
export function installMonthBarClicks(): void {
  const bars = document.getElementById('liuyue-bars');
  const picker = document.getElementById('trend-month-picker') as HTMLSelectElement | null;
  if (!bars || !picker) return;
  // 已经装过就不要再来一遍（StrictMode / 路由回切都会重跑调用方）
  if (bars.dataset.monthClicks === 'on') return;
  bars.dataset.monthClicks = 'on';

  /** 把当前选中项同步到柱子的 aria 状态（视觉高亮由参考稿脚本自己加 is-selected）。 */
  const syncAria = () => {
    const current = Number(picker.value);
    Array.from(bars.children).forEach((col, index) => {
      const el = col as HTMLElement;
      el.dataset.month = String(index);
      el.setAttribute('role', 'button');
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', String(index === current));
    });
  };

  /** 选中第 index 个月：改下拉值 + 派发 change，剩下的交给参考稿脚本。 */
  const selectMonth = (index: number) => {
    if (!Number.isFinite(index) || index < 0 || index >= picker.options.length) return;
    picker.value = String(index);
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    syncAria();
  };

  bars.addEventListener('click', (event) => {
    const hit = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-month]');
    if (hit) selectMonth(Number(hit.dataset.month));
  });

  bars.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const hit = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-month]');
    if (!hit) return;
    event.preventDefault();
    selectMonth(Number(hit.dataset.month));
  });

  // 参考稿脚本在切换时会重建/改写柱子，aria 状态跟着重算一次
  new MutationObserver(syncAria).observe(bars, { childList: true, subtree: true, attributeFilter: ['class'] });
  syncAria();
}