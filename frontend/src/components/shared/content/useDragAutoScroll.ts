import { useCallback, useEffect, useRef } from 'react';

type Scroller = HTMLElement | Window;

const EDGE = 90; // px da borda em que a rolagem começa
const MAX_SPEED = 18; // px por quadro

function scrollParent(node: Element | null): Scroller {
  let el = node?.parentElement ?? null;
  while (el) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) return el;
    el = el.parentElement;
  }
  return window;
}

function bounds(scroller: Scroller) {
  if (scroller === window) return { top: 0, bottom: window.innerHeight };
  const rect = (scroller as HTMLElement).getBoundingClientRect();
  return { top: Math.max(rect.top, 0), bottom: Math.min(rect.bottom, window.innerHeight) };
}

/**
 * Rola a página (ou o modal) enquanto o item é arrastado perto da borda,
 * para levar um bloco para qualquer posição de uma lista longa.
 * Uso: <Reorder.Item onDragStart={autoScroll.start} onDrag={autoScroll.move} onDragEnd={autoScroll.stop} />
 */
export function useDragAutoScroll() {
  const scroller = useRef<Scroller | null>(null);
  const pointerY = useRef(0);
  const frame = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    scroller.current = null;
  }, []);

  const start = useCallback((event: MouseEvent | TouchEvent | PointerEvent) => {
    scroller.current = scrollParent(event.target as Element | null);
    if (frame.current !== null) return;
    const loop = () => {
      const target = scroller.current;
      if (!target) return;
      const { top, bottom } = bounds(target);
      const y = pointerY.current;
      let delta = 0;
      if (y < top + EDGE) delta = -Math.ceil(MAX_SPEED * Math.min(1, (top + EDGE - y) / EDGE));
      else if (y > bottom - EDGE) delta = Math.ceil(MAX_SPEED * Math.min(1, (y - (bottom - EDGE)) / EDGE));
      if (delta !== 0) target.scrollBy({ top: delta });
      frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  }, []);

  const move = useCallback((event: MouseEvent | TouchEvent | PointerEvent) => {
    if ('clientY' in event) pointerY.current = event.clientY;
    else if (event.touches?.[0]) pointerY.current = event.touches[0].clientY;
  }, []);

  useEffect(() => stop, [stop]);

  return { start, move, stop };
}
