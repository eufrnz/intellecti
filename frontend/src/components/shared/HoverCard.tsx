import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Atraso para abrir com o mouse (evita abrir ao só passar por cima) e para fechar (permite ir até o cartão). */
const OPEN_DELAY = 280;
const CLOSE_DELAY = 120;
/** Se outro cartão fechou há pouco, o próximo abre na hora e sem animação (percorrer vários fica rápido). */
const INSTANT_WINDOW = 400;
const GAP = 10;
const MARGIN = 8;

let lastClosedAt = 0;
/** Cartões abertos agora: passar de um para o vizinho abre o próximo na hora. */
let openCards = 0;

type Placement = { top: number; left: number; side: 'top' | 'bottom'; arrowX: number };

/**
 * Cartão informativo que substitui o tooltip nativo (title): abre ao passar o mouse, ao focar com o teclado
 * e ao tocar (celular). Fica acima do item quando há espaço, senão abaixo, e cresce a partir do item.
 */
export function HoverCard({ content, children, label, className = '', width = 272 }: {
  content: ReactNode;
  children: ReactNode;
  /** Nome acessível do gatilho (o que o leitor de tela anuncia). */
  label: string;
  className?: string;
  width?: number;
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [instant, setInstant] = useState(false);
  const [place, setPlace] = useState<Placement | null>(null);

  const clear = () => window.clearTimeout(timer.current);

  const show = useCallback((delay: number) => {
    clear();
    const quick = openCards > 0 || Date.now() - lastClosedAt < INSTANT_WINDOW;
    timer.current = window.setTimeout(() => {
      setInstant(quick);
      setMounted(true);
    }, quick ? 0 : delay);
  }, []);

  const hide = useCallback((delay: number) => {
    clear();
    timer.current = window.setTimeout(() => {
      setVisible(false);
      lastClosedAt = Date.now();
      // Saída mais rápida que a entrada; desmonta depois da transição.
      timer.current = window.setTimeout(() => setMounted(false), 110);
    }, delay);
  }, []);

  useEffect(() => clear, []);

  useEffect(() => {
    if (!visible) return;
    openCards++;
    return () => { openCards--; };
  }, [visible]);

  // Posiciona depois de medir o cartão e só então mostra (sem "pular" de lugar).
  useLayoutEffect(() => {
    if (!mounted || !triggerRef.current || !cardRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const h = cardRef.current.offsetHeight;
    const side: 'top' | 'bottom' = r.top - h - GAP < MARGIN ? 'bottom' : 'top';
    const centerX = r.left + r.width / 2;
    const left = Math.min(Math.max(MARGIN, centerX - width / 2), window.innerWidth - width - MARGIN);
    const top = side === 'top' ? r.top - h - GAP : r.bottom + GAP;
    setPlace({ top, left, side, arrowX: Math.min(Math.max(16, centerX - left), width - 16) });
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [mounted, width]);

  // Esc, toque fora, rolagem e redimensionamento fecham o cartão.
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(0); };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!triggerRef.current?.contains(t) && !cardRef.current?.contains(t)) hide(0);
    };
    const onMove = () => hide(0);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [mounted, hide]);

  const originY = place?.side === 'top' ? '100%' : '0%';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-describedby={mounted ? id : undefined}
        aria-expanded={mounted}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') show(OPEN_DELAY); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') hide(CLOSE_DELAY); }}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(0); }}
        onBlur={() => hide(0)}
        onClick={() => (mounted && visible ? hide(0) : show(0))}
        className={`rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#081774]/40 ${className}`}
      >
        {children}
      </button>
      {mounted && createPortal(
        <div
          ref={cardRef}
          id={id}
          role="tooltip"
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') clear(); }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') hide(CLOSE_DELAY); }}
          className="fixed z-50 bg-white rounded-2xl border border-gray-100 p-4 text-left shadow-[0_16px_40px_-8px_rgba(19,19,54,0.22),0_2px_6px_rgba(19,19,54,0.06)] motion-reduce:!transform-none"
          style={{
            width,
            top: place?.top ?? -9999,
            left: place?.left ?? -9999,
            opacity: visible ? 1 : 0,
            transform: visible ? 'none' : `translateY(${place?.side === 'bottom' ? -4 : 4}px) scale(0.96)`,
            transformOrigin: `${place?.arrowX ?? width / 2}px ${originY}`,
            transition: instant ? 'none' : visible
              ? 'opacity 160ms cubic-bezier(0.23, 1, 0.32, 1), transform 160ms cubic-bezier(0.23, 1, 0.32, 1)'
              : 'opacity 100ms ease-out, transform 100ms ease-out',
            pointerEvents: visible ? 'auto' : 'none',
          }}
        >
          {content}
          {place && (
            <span
              aria-hidden="true"
              className="absolute w-3 h-3 bg-white border-gray-100 rotate-45"
              style={{
                left: place.arrowX - 6,
                ...(place.side === 'top'
                  ? { bottom: -6.5, borderRightWidth: 1, borderBottomWidth: 1 }
                  : { top: -6.5, borderLeftWidth: 1, borderTopWidth: 1 }),
              }}
            />
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
