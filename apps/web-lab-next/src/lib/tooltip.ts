export type TipArg = string | { text: string; shortcut?: string } | null | undefined;
let tipEl: HTMLDivElement | null = null;
let showTimer: number | null = null;
let activeNode: HTMLElement | null = null;
let globalsBound = false;
function canHover(): boolean { return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(hover: hover) and (pointer: fine)').matches : false; }
function bindGlobals(): void {
  if (globalsBound || typeof window === 'undefined') return;
  globalsBound = true;
  window.addEventListener('pointerdown', hideTip, { passive: true });
  window.addEventListener('scroll', hideTip, { passive: true, capture: true });
}
function ensureTipEl(): HTMLDivElement {
  if (tipEl && document.body.contains(tipEl)) return tipEl;
  tipEl = document.createElement('div'); tipEl.className = 'bayda-tip';
  tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true;
  document.body.appendChild(tipEl); return tipEl;
}
function hideTip(): void {
  if (showTimer) { clearTimeout(showTimer); showTimer = null; }
  activeNode = null; if (tipEl) tipEl.hidden = true;
}
function positionTip(target: HTMLElement, el: HTMLDivElement): void {
  const r = target.getBoundingClientRect(); el.hidden = false;
  el.style.left = '0px'; el.style.top = '0px';
  const tr = el.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, r.left + r.width / 2 - tr.width / 2));
  let top = r.bottom + 8;
  if (top + tr.height > window.innerHeight - 8) top = Math.max(8, r.top - tr.height - 8);
  el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px';
}
export function tip(node: HTMLElement, param: TipArg) {
  bindGlobals(); let current = param;
  function renderAndShow(immediate: boolean) {
    if (!canHover()) return;
    const data = typeof current === 'string' ? { text: current } : current;
    if (!(data && data.text)) return;
    if (showTimer) clearTimeout(showTimer);
    showTimer = window.setTimeout(() => {
      activeNode = node; const el = ensureTipEl(); el.replaceChildren();
      const span = document.createElement('span'); span.textContent = data ? data.text : ''; el.appendChild(span);
      if (data && data.shortcut) { const kbd = document.createElement('kbd'); kbd.textContent = data.shortcut; el.appendChild(kbd); }
      positionTip(node, el);
    }, immediate ? 20 : 140);
  }
  const onEnter = () => { renderAndShow(false); };
  const onLeave = () => { if (activeNode === node || showTimer) hideTip(); };
  node.addEventListener('mouseenter', onEnter); node.addEventListener('mouseleave', onLeave); node.addEventListener('pointerdown', hideTip);
  return { update(next: TipArg) { current = next; if (activeNode === node) hideTip(); }, destroy() { if (activeNode === node) hideTip(); node.removeEventListener('mouseenter', onEnter); node.removeEventListener('mouseleave', onLeave); node.removeEventListener('pointerdown', hideTip); } };
}