import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/faq')({ component: Faq });

const ITEMS = [
  ['排盘准不准？口径是什么？', '按立春换年换月、子时可选早/晚规则、真太阳时按出生地经度校准、历史夏令时自动扣除。分数是规则模型分，不是预测。'],
  ['出生时间不详怎么办？', '时柱会不准，建议先按大概时辰排，年月日三柱与大运仍可参考；之后知道确切时间可改档重排。'],
  ['我的生辰数据会被收集吗？', '不会。无账号、无分析、无追踪，档案只存本机浏览器/App 本地，清除档案即可删除。'],
  ['这是算命预测吗？', '内容是传统命理规则的结构化呈现，仅供传统文化参考与自我了解，不构成医疗、法律、投资或人生决策建议。'],
  ['iOS 版在哪里下载？', 'App Store 搜索玄知国学，或打开 https://apps.apple.com/app/id6796499456（审核通过上架后可下载）。'],
  ['为什么生肖默认是马？', '默认显示当前年份生肖，按立春换年；2026 丙午年为马。你手动选过生肖后以你的选择为准。'],
];

function Faq() {
  return (
    <main className="page">
      <h1>常见问题</h1>
      <div className="accordion">
        {ITEMS.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><div className="acc-body">{a}</div></details>
        ))}
      </div>
    </main>
  );
}
