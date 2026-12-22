import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/blog')({ component: Blog });

const POSTS = [
  ['真太阳时为什么影响时柱', '钟表时间是时区时间，命理用的是出生地太阳时间。经度每差 1 度约差 4 分钟，临界时辰会直接换柱。玄知国学按出生地经度校准，并写明偏移分钟数。'],
  ['立春换年：生肖为什么不是正月初一', '八字年柱以立春为界，生肖同理。立春前出生仍属上一年生肖，官网与 App 的今年生肖都按立春切换。'],
  ['十神速览：日主看世界的方式', '以日干为我，生我者印、我生者食伤、克我者官杀、我克者财、同我者比劫。阴阳同异再分正偏，十神由此而来。'],
  ['大运与流年怎么读', '大运是十年一段的环境底色，流年是当年的触发。先看喜用是否得力，再看十神主题，分数只是规则模型参考。'],
  ['合盘看什么：互补比相同更重要', '五行互补、日主生克、地支六合三合与冲刑一起看。合盘分数是结构模型，不是关系判决。'],
];

function Blog() {
  return (
    <main className="page">
      <h1>命理博客</h1>
      <p style={{ color: 'var(--muted)' }}>术语科普与方法论，读完去控制台排自己的盘。</p>
      <div className="accordion">
        {POSTS.map(([title, body]) => (
          <details key={title}><summary>{title}</summary><div className="acc-body">{body}</div></details>
        ))}
      </div>
    </main>
  );
}
