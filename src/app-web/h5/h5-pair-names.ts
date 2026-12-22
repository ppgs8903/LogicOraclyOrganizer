/**
 * @file web/src/h5/h5-pair-names.ts — 「双人合盘」两个人名的就地编辑
 * @module web/h5
 * @why 合盘页的两个称谓（自己 / 对方）原来在代码里写死成「林致远 / 沈清禾」，
 *      用户改不了 —— 这里在两个人名旁边各挂一个编辑按钮，点开直接改，改完把这一页里
 *      所有出现旧名字的地方一起换掉（图例、月份说明、对比说明、切人按钮）。
 * @deps 无（纯 DOM），必须等 installModules() 把 #sec-compat 渲染出来
 * @used-by web/src/pages/H5Page.tsx
 *
 * 只改这一页的显示名，不动排盘页的命主称谓与命盘页的页头。
 */
const EDITED = 'pairNameEditable'

/** 编辑态输入框：跟「自定义资料」表单里那个称谓输入框同一套样式 */
const INPUT_CLASS =
  'w-24 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-xs py-gutter-xs font-title text-title-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none'

/**
 * 把 #sec-compat 里所有文本节点中的旧名字换成新名字。
 * 这样图例、月份说明、对比文案这些由脚本动态生成的句子不会残留旧称呼。
 */
function renameAcross(scope: ParentNode, from: string, to: string) {
  if (!from || from === to) return
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  const targets: Text[] = []
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (node.nodeValue?.includes(from)) targets.push(node)
  }
  targets.forEach(node => {
    node.nodeValue = node.nodeValue!.split(from).join(to)
  })
}

/** 一次编辑会话：把人名换成输入框，回车/失焦保存，Esc 取消 */
function startEdit(label: HTMLElement) {
  if (label.dataset.pairNameEditing === '1') return
  const previous = label.textContent?.trim() ?? ''
  label.dataset.pairNameEditing = '1'

  const input = document.createElement('input')
  input.type = 'text'
  input.value = previous
  input.className = INPUT_CLASS
  input.setAttribute('aria-label', '修改称谓')
  label.textContent = ''
  label.append(input)
  input.focus()
  input.select()

  const container = label.closest('#sec-compat') ?? document

  const finish = (commit: boolean) => {
    if (label.dataset.pairNameEditing !== '1') return
    delete label.dataset.pairNameEditing
    const next = input.value.trim()
    label.textContent = commit && next ? next : previous
    const button = label.nextElementSibling?.querySelector('button')
    if (button) {
      button.setAttribute('aria-label', `修改「${label.textContent.trim()}」的称谓`)
    }
    if (commit && next && next !== previous) {
      renameAcross(container, previous, next)
      // 其他视图里同名节点的按钮 aria-label 也跟着换掉
      container.querySelectorAll<HTMLButtonElement>('button[aria-label^="修改"]').forEach(item => {
        const target = item.parentElement?.previousElementSibling
        if (target) item.setAttribute('aria-label', `修改「${target.textContent?.trim() ?? ''}」的称谓`)
      })
    }
  }

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      finish(true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      finish(false)
    }
  })
  input.addEventListener('blur', () => finish(true))
}

/** 在人名节点后面挂一个编辑按钮（幂等：重复调用不会叠加） */
function attachEditor(label: HTMLElement | null) {
  if (!label || label.dataset[EDITED] === 'ready') return
  label.dataset[EDITED] = 'ready'

  const button = document.createElement('button')
  button.type = 'button'
  button.className =
    'px-gutter-xs py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-outline-variant text-dark-primary font-label text-label-sm leading-none'
  button.setAttribute('aria-label', `修改「${label.textContent?.trim() ?? ''}」的称谓`)
  button.title = '修改称谓'
  button.textContent = '✎'
  button.addEventListener('click', event => {
    event.preventDefault()
    startEdit(label)
  })

  // 名字和按钮包进同一个行内盒：在 .h5-pair-person 这种竖排容器里也贴着名字排，不会掉到下一行
  const row = document.createElement('span')
  row.className = 'h5-pair-name-row'
  label.before(row)
  row.append(label, button)

  // 名字被换掉、外层重新渲染后，按钮跟着重挂
  const observer = new MutationObserver(() => {
    if (!label.isConnected || row.contains(label)) return
    row.append(label)
  })
  observer.observe(label.parentElement ?? label, { childList: true, subtree: true })
}

/**
 * 装上两个人名的编辑入口。
 *
 * 自己名额 = #p1-compat-name，对方名额 = #p2-name；
 * 合盘对象切换会重绘这一块，所以用 MutationObserver 盯着容器，新增的名字节点也会被挂上按钮。
 *
 * @side-effects 往 #sec-compat 里插按钮、编辑时改写文本节点
 */
export function installPairNames() {
  const section = document.getElementById('sec-compat')
  if (!section) return

  const wire = () => {
    // 经典视图（React 渲染的两张人物卡）用 id；缘分视图与脚本注入的人物卡只有 .h5-pair-person > strong
    const candidates: (HTMLElement | null)[] = [
      document.getElementById('p1-compat-name'),
      document.getElementById('p2-name'),
      document.getElementById('yuanfen-p2-name'),
      ...section.querySelectorAll<HTMLElement>('.h5-pair-person > strong'),
      ...section.querySelectorAll<HTMLElement>('.h5-pair-person > div > strong'),
    ]
    candidates.forEach(node => {
      if (node && node.textContent?.trim() && !/\d/.test(node.textContent)) attachEditor(node)
    })
  }
  wire()

  const watcher = new MutationObserver(() => wire())
  watcher.observe(section, { childList: true, subtree: true })
}