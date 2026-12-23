import gsap from 'gsap';
import type Lenis from 'lenis';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';

export { gsap };

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* Phones and tablets get lighter motion: no blur (heavy for their graphics chips), roughly half the durations,
   and the stagger between items is capped, so a page settles in about half a second. Desktop is unchanged. */
export const lite = !fine;
/** A duration in seconds: shortened on touch screens. */
export const dur = (seconds: number) => (lite ? Math.max(0.25, seconds * 0.45) : seconds);
/** A stagger between items: on touch screens the whole run takes at most 0.15 s, however many items. */
export const stag = (each: number) => (lite ? { amount: 0.15 } : each);
/** A blur to animate from / to; nothing on touch screens, which fade and slide only. */
export const blur = (px: number) => (lite ? {} : { filter: `blur(${px}px)` });
export const unblur = lite ? {} : { filter: 'blur(0px)' };

/** Smooth scrolling and scroll-linked animation live in ./scroll, which only the pages that need them load.
 *  Once loaded it registers itself here, so shared code can use it when it exists and skip it when it does not. */
export const scrollKit: { current: { lenis: Lenis | null; ScrollTrigger: typeof ScrollTrigger } | null } = { current: null };

export const scrollToY = (y: number, immediate = false) => {
  const lenis = scrollKit.current?.lenis;
  if (lenis) lenis.scrollTo(y, immediate ? { immediate: true } : { duration: 1.2 });
  else scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
};

/** Everything a page registers here is undone before the next page is swapped in. */
const cleanups: (() => void)[] = [];
export const onCleanup = (fn: () => void) => void cleanups.push(fn);
export const runCleanups = () => {
  while (cleanups.length) {
    try {
      cleanups.pop()!();
    } catch (error) {
      console.error(error);
    }
  }
};

export const listen = <K extends keyof WindowEventMap>(
  target: Window | Document | Element,
  type: K | string,
  handler: (event: any) => void,
  options?: boolean | AddEventListenerOptions,
) => {
  target.addEventListener(type, handler, options);
  onCleanup(() => target.removeEventListener(type, handler, options));
};

/** The custom cursor: a dot that grows into a labelled pink circle over interactive media. */
export const big = (on: boolean, label?: string) => {
  const cursor = document.querySelector<HTMLElement>('.cursor');
  if (!cursor) return;
  cursor.classList.toggle('big', on);
  if (label) cursor.querySelector('span')!.textContent = label;
};

export const hoverCursor = (el: Element, label: string) => {
  if (!fine) return;
  listen(el, 'mouseenter', () => big(true, label));
  listen(el, 'mouseleave', () => big(false));
};

/** Wraps every word in a mask so it can rise into place. Returns the inner spans. */
export const split = (el: HTMLElement) => {
  const out: HTMLElement[] = [];
  (function walk(node: Node) {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        (child.textContent ?? '').split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const word = document.createElement('span');
          word.className = 'w';
          const inner = document.createElement('span');
          inner.textContent = part;
          word.appendChild(inner);
          frag.appendChild(word);
          out.push(inner);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    });
  })(el);
  return out;
};

/** 3D tilt plus a moving glare on `target`, driven by the pointer over `area`. */
export const tilt = (area: Element, target: HTMLElement, amount: number) => {
  if (!fine) return;
  const rotateY = gsap.quickTo(target, 'rotateY', { duration: 0.6, ease: 'power3' });
  const rotateX = gsap.quickTo(target, 'rotateX', { duration: 0.6, ease: 'power3' });
  listen(area, 'mousemove', (event: MouseEvent) => {
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    rotateY((x - 0.5) * amount);
    rotateX((0.5 - y) * amount);
    target.style.setProperty('--mx', `${x * 100}%`);
    target.style.setProperty('--my', `${y * 100}%`);
  });
  listen(area, 'mouseleave', () => {
    rotateY(0);
    rotateX(0);
  });
};

export const refresh = () => scrollKit.current?.ScrollTrigger.refresh();

export const enter = (targets: gsap.TweenTarget, vars: gsap.TweenVars = {}) => {
  if (reduce) return;
  gsap.fromTo(
    targets,
    { y: lite ? 24 : 40, opacity: 0, ...blur(8) },
    { y: 0, opacity: 1, ...unblur, duration: dur(1), ease: 'expo.out', stagger: stag(0.06), clearProps: 'filter,transform,opacity', ...vars, ...(lite ? { stagger: stag(0.06) } : {}) },
  );
};
