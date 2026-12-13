import { listen, onCleanup, refresh } from './core';

/* Desktop headings: hover, focus or click opens one; it closes again when the pointer (or keyboard focus) leaves.
   Opening a heading moves its neighbours, so a plain hover handler would flicker: a heading could slide under a
   resting cursor and take over. So only real mouse movement counts, after a short pause, and the heading must still
   be under the cursor when the pause ends. */
export const competencies = () => {
  const root = document.querySelector<HTMLElement>('.comp');
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('.comp-item')];
  let timer = 0;
  let closing = 0;
  let measuring = 0;
  let pending: HTMLElement | null = null;
  let settledAt = 0;
  let x = 0, y = 0;

  const cancel = () => {
    window.clearTimeout(timer);
    pending = null;
  };
  const keep = () => {
    window.clearTimeout(closing);
    closing = 0;
  };
  /* one open at a time, or none; what follows the block moves with it, so scroll positions are measured again */
  const show = (item: HTMLElement | null) => {
    items.forEach((other) => {
      const on = other === item;
      other.classList.toggle('on', on);
      other.querySelector('button')!.setAttribute('aria-expanded', String(on));
    });
    window.clearTimeout(measuring);
    measuring = window.setTimeout(refresh, 560);
  };
  const activate = (item: HTMLElement) => {
    cancel();
    keep();
    if (item.classList.contains('on')) return;
    show(item);
    settledAt = performance.now() + 320;
  };
  /* a short grace period, so brushing past the edge does not close it */
  const closeSoon = () => {
    if (closing || !root.querySelector('.comp-item.on')) return;
    closing = window.setTimeout(() => {
      closing = 0;
      show(null);
    }, Math.max(220, settledAt - performance.now()));
  };
  const headingAt = (target: Element | null) => target?.closest('button')?.closest<HTMLElement>('.comp-item') ?? null;

  listen(root, 'pointermove', (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX;
    y = event.clientY;
    if ((event.target as Element).closest('.comp-item')) keep();
    else closeSoon();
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
  listen(root, 'pointerleave', (event: PointerEvent) => {
    cancel();
    if (event.pointerType === 'mouse') closeSoon();
  });
  /* touch screens have no leaving: a tap elsewhere closes */
  listen(document, 'pointerdown', (event: PointerEvent) => {
    if (!(event.target as Element).closest('.comp-item') && root.querySelector('.comp-item.on')) show(null);
  });
  listen(root, 'focusout', (event: FocusEvent) => {
    if (!root.contains(event.relatedTarget as Node | null)) closeSoon();
  });
  items.forEach((item) => {
    const button = item.querySelector('button')!;
    listen(button, 'click', () => activate(item));
    /* keyboard focus only: a mouse press is already handled by hover and click */
    listen(button, 'focus', () => {
      if (button.matches(':focus-visible')) activate(item);
    });
  });
  onCleanup(() => {
    cancel();
    keep();
    window.clearTimeout(measuring);
  });
};
