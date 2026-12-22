// @ts-nocheck

const chevron = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const check = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8 3 3 6-6" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>'
let dismissOpen: (() => void) | undefined
const inset = 8
const gap = 6

function menuBounds(trigger: HTMLElement) {
  const viewport = window.visualViewport
  const width = document.documentElement.clientWidth
  const height = document.documentElement.clientHeight
  const left = viewport?.offsetLeft ?? 0
  const top = viewport?.offsetTop ?? 0
  const right = Math.min(width, left + (viewport?.width ?? width))
  const bottom = Math.min(height, top + (viewport?.height ?? height))
  const shell = trigger.closest('main')?.parentElement
  const frame = shell?.getBoundingClientRect()
  const header = shell?.querySelector('header')?.getBoundingClientRect()
  const dock = shell?.querySelector('.h5-star-nav')?.getBoundingClientRect()
  return {
    left: Math.max(left, frame?.left ?? left) + inset,
    right: Math.min(right, frame?.right ?? right) - inset,
    top: Math.max(top, header?.height && header.top < bottom ? header.bottom : top) + inset,
    bottom: Math.min(bottom, dock?.height && dock.bottom > top ? dock.top : bottom) - inset,
  }
}

export function enhanceSelect(select: HTMLSelectElement) {
  const labels = Array.from(select.labels ?? [])
  const label = select.getAttribute('aria-label') || labels[0]?.textContent?.trim() || '选择选项'
  const compact = select.id === 'intake-mode-picker' || select.hasAttribute('data-select-compact')
  const menu = document.createElement('div')
  menu.id = `${select.id}-options`
  menu.className = 'h5-select-menu'
  menu.setAttribute('role', 'listbox')
  menu.setAttribute('aria-label', label)
  menu.hidden = true

  const trigger = document.createElement('button')
  trigger.id = `${select.id}-trigger`
  trigger.type = 'button'
  trigger.className = `h5-select-trigger${compact ? ' is-compact' : ''}`
  trigger.setAttribute('role', 'combobox')
  trigger.setAttribute('aria-controls', menu.id)
  trigger.setAttribute('aria-expanded', 'false')
  trigger.innerHTML = `<span></span>${chevron}`
  const value = trigger.firstElementChild!
  const choices = Array.from(select.options).filter(option => !option.disabled)
  const items = choices.map((option, index) => {
    const item = document.createElement('div')
    item.id = `${menu.id}-${index}`
    item.className = 'h5-select-option'
    item.setAttribute('role', 'option')
    const text = document.createElement('span')
    text.textContent = option.label
    item.append(text)
    item.insertAdjacentHTML('beforeend', check)
    item.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && active !== index) setActive(index, false)
    })
    item.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse') event.preventDefault()
    })
    item.addEventListener('click', () => commit(index))
    menu.append(item)
    return item
  })

  let active = -1
  let lastKey = 0
  let query = ''
  const selectedIndex = () => choices.findIndex(option => option.selected)
  const sync = () => {
    const current = select.selectedOptions[0]?.label || label
    value.textContent = current
    trigger.setAttribute('aria-label', current === label ? label : `${label}：${current}`)
    trigger.disabled = select.disabled
    items.forEach((item, i) => item.setAttribute('aria-selected', String(i === selectedIndex())))
  }
  function setActive(index: number, reveal = true) {
    active = Math.max(0, Math.min(index, items.length - 1))
    const item = items[active]
    if (!item) return
    items.forEach((entry, i) => entry.classList.toggle('is-active', i === active))
    trigger.setAttribute('aria-activedescendant', item.id)
    if (reveal) {
      const top = item.offsetTop
      if (top < menu.scrollTop) menu.scrollTop = top
      else if (top + item.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = top + item.offsetHeight - menu.clientHeight
    }
  }
  function position(revealTrigger = false) {
    let rect = trigger.getBoundingClientRect()
    if (!rect.width || !rect.height) return close()
    let bounds = menuBounds(trigger)
    const minimum = (items[0]?.offsetHeight ?? 44) + 10
    const space = () => ({ below: bounds.bottom - rect.bottom - gap, above: rect.top - bounds.top - gap })
    if (revealTrigger && (rect.top < bounds.top || rect.bottom > bounds.bottom ||
      Math.max(space().above, space().below) < minimum)) {
      window.scrollBy({ top: (rect.top + rect.bottom - bounds.top - bounds.bottom) / 2, behavior: 'instant' })
      rect = trigger.getBoundingClientRect()
      bounds = menuBounds(trigger)
    }
    if (rect.bottom <= bounds.top || rect.top >= bounds.bottom || rect.right <= bounds.left || rect.left >= bounds.right) return close()
    const menuWidth = Math.min(bounds.right - bounds.left, Math.max(rect.width, compact ? 152 : 0))
    if (menuWidth <= 0) return close()
    const left = select.id === 'intake-mode-picker' ? rect.right - menuWidth : rect.left
    menu.style.width = `${menuWidth}px`
    menu.style.left = `${Math.max(bounds.left, Math.min(left, bounds.right - menuWidth))}px`

    const { below, above } = space()
    const desired = Math.min(menu.scrollHeight + 2, 280)
    const down = below >= desired || below >= above
    const maxHeight = Math.floor(Math.min(desired, down ? below : above))
    if (maxHeight < minimum) return close()
    menu.style.maxHeight = `${maxHeight}px`
    menu.style.top = `${down ? rect.bottom + gap : rect.top - gap - menu.getBoundingClientRect().height}px`
    menu.dataset.side = down ? 'below' : 'above'
  }
  let frame = 0
  function schedulePosition(event?: Event) {
    if (frame || event?.target === menu) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!menu.hidden) {
        position()
        if (!menu.hidden && active !== -1) setActive(active)
      }
    })
  }
  const panel = select.closest('.view-panel')
  const panelObserver = new MutationObserver(() => {
    if (trigger.closest('[hidden]')) close()
    else schedulePosition()
  })
  function close() {
    if (menu.hidden) return
    menu.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    trigger.removeAttribute('aria-activedescendant')
    query = ''
    if (dismissOpen === close) dismissOpen = undefined
    document.removeEventListener('pointerdown', outside)
    document.removeEventListener('focusin', outside)
    window.removeEventListener('scroll', schedulePosition, true)
    window.removeEventListener('resize', schedulePosition)
    window.visualViewport?.removeEventListener('resize', schedulePosition)
    window.visualViewport?.removeEventListener('scroll', schedulePosition)
    panelObserver.disconnect()
    cancelAnimationFrame(frame)
    frame = 0
  }
  function outside(event: Event) {
    if (!event.composedPath().includes(trigger) && !event.composedPath().includes(menu)) close()
  }
  function open(index = selectedIndex()) {
    if (trigger.disabled || !items.length) return
    dismissOpen?.()
    dismissOpen = close
    menu.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    position(true)
    if (menu.hidden) return
    setActive(index)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    window.addEventListener('scroll', schedulePosition, { capture: true, passive: true })
    window.addEventListener('resize', schedulePosition)
    window.visualViewport?.addEventListener('resize', schedulePosition)
    window.visualViewport?.addEventListener('scroll', schedulePosition)
    if (panel) panelObserver.observe(panel, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
  }
  function commit(index: number) {
    const next = choices[index]
    close()
    trigger.focus({ preventScroll: true })
    if (!next || select.value === next.value) return
    select.value = next.value
    select.dispatchEvent(new Event('change', { bubbles: true }))
    sync()
  }
  trigger.addEventListener('click', () => {
    trigger.focus({ preventScroll: true })
    if (menu.hidden) open(); else close()
  })
  trigger.addEventListener('keydown', event => {
    const isOpen = !menu.hidden
    switch (event.key) {
      case 'Escape':
        if (isOpen) { event.preventDefault(); close() }
        return
      case 'Tab':
        close()
        return
      case ' ':
      case 'Enter':
        event.preventDefault()
        if (isOpen) commit(active); else open()
        return
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Home':
      case 'End': {
        event.preventDefault()
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
          : (isOpen ? active + (event.key === 'ArrowDown' ? 1 : -1) : selectedIndex())
        if (isOpen) setActive(target); else open(target)
        return
      }
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.altKey || event.metaKey) return
        event.preventDefault()
        const now = Date.now()
        query = (now - lastKey < 650 ? query : '') + event.key.toLocaleLowerCase()
        lastKey = now
        const match = choices.findIndex(option => option.label.toLocaleLowerCase().startsWith(query))
        if (match !== -1) { if (isOpen) setActive(match); else open(match) }
      }
    }
  })

  select.after(trigger)
  labels.forEach(node => { node.htmlFor = trigger.id })
  select.hidden = true
  select.tabIndex = -1
  select.setAttribute('aria-hidden', 'true')
  document.body.append(menu)
  select.addEventListener('change', sync)
  sync()
  return sync
}
