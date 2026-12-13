import { listen, onCleanup } from './core';

/* Desktop headings: hover, focus or click makes one active, and it stays so.
   Opening a heading moves its neighbours, so a plain hover handler would flicker: a heading could slide under a
   resting cursor and take over. So only real mouse movement counts, after a short pause, and the heading must still
   be under the cursor when the pause ends. */
export const competencies = () => {
  const root = document.querySelector<HTMLElement>('.comp');
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('.comp-item')];
  let timer = 0;
  let pending: HTMLElement | null = null;
  let settledAt = 0;
  let x = 0, y = 0;

  const cancel = () => {
    window.clearTimeout(timer);
    pending = null;
  };
  const activate = (item: HTMLElement) => {
    cancel();
    if (item.classList.contains('on')) return;
    items.forEach((other) => {
      const on = other === item;
      other.classList.toggle('on', on);
      other.querySelector('button')!.setAttribute('aria-expanded', String(on));
    });
    settledAt = performance.now() + 320;
  };
  const headingAt = (target: Element | null) => target?.closest('button')?.closest<HTMLElement>('.comp-item') ?? null;

  listen(root, 'pointermove', (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX;
    y = event.clientY;
    const item = headingAt(event.target as Element);
    if (!item || item.classList.contains('on')) return cancel();
    if (item === pending) return;
    cancel();
    pending = item;
    timer = window.setTimeout(() => {
      if (headingAt(document.elementFromPoint(x, y)) === item) activate(item);
      else pending = null;
    }, Math.max(90, settledAt - performance.now()));
  });
  listen(root, 'pointerleave', cancel);
  items.forEach((item) => {
    const button = item.querySelector('button')!;
    listen(button, 'click', () => activate(item));
    /* keyboard focus only: a mouse press is already handled by hover and click */
    listen(button, 'focus', () => {
      if (button.matches(':focus-visible')) activate(item);
    });
  });
  onCleanup(cancel);
};
