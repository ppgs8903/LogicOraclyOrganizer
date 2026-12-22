/**
 * @file web/src/h5/react/PrivacyFooter.tsx — 页脚娱乐免责小字
 * @module web/h5/react
 * @why 协议入口已统一收进右上角设置（SettingsSheet），页脚只保留一行
 *      「仅供文化参考」免责声明，结果页底部常驻可见即可。
 * @deps 无
 * @used-by web/src/h5/react/PageShell.tsx
 */

const DISCLAIMER = '内容按传统排盘规则自动推算，仅供传统文化参考与自我了解，不构成医疗、法律、投资或人生决策建议。隐私政策与服务条款在右上角设置里。';

/**
 * 页脚免责小字。
 *
 * @returns main 末尾的免责声明段落
 */
export function PrivacyFooter() {
  return (
    <footer className="h5-app-footer" style={{ marginTop: '8px', paddingBottom: '8px', textAlign: 'center' }}>
      <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.7, color: '#8f9aa6' }}>{DISCLAIMER}</p>
    </footer>
  );
}
