import { listen, onCleanup, reduce } from './core';

/* The text of an article is on the page from the first paint and never moves. Only the cover and the pictures
   ease in once, when they come into view; with reduced motion nothing animates. */
export const init = () => {
  /* "Copy link": the button only exists for people with JavaScript */
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    button.hidden = false;
    const note = button.parentElement?.querySelector<HTMLElement>('.share-note');
    let timer = 0;
    listen(button, 'click', async () => {
      const text = button.dataset.copy ?? location.href;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const area = Object.assign(document.createElement('textarea'), { value: text });
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      if (note) note.textContent = button.dataset.copied ?? 'Link copied';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => note && (note.textContent = ''), 2200);
    });
    onCleanup(() => window.clearTimeout(timer));
  });
  /* a code block that scrolls sideways must be reachable with the keyboard */
  document.querySelectorAll<HTMLElement>('.prose pre').forEach((pre) => {
    if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0;
  });
  const items = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  if (reduce || !items.length || !('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      (entry.target as HTMLElement).classList.add('seen');
      watch.unobserve(entry.target);
    }),
    { rootMargin: '0px 0px -8% 0px' },
  );
  items.forEach((item) => {
    item.classList.add('will-reveal');
    watch.observe(item);
  });
  onCleanup(() => watch.disconnect());
  listen(window, 'pageshow', () => items.forEach((item) => item.classList.add('seen')));
};
