import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, HelpCircle, Trash2 } from 'lucide-react';
import { registerConfirmHost, type PendingConfirm } from './confirm';

/** Modal de confirmação: mesmo visual do modal "Excluir plano". API em ./confirm.ts. */
const TONES = {
  danger: { icon: Trash2, iconColor: '#DC2626', iconBg: '#FEF2F2', button: 'bg-[#DC2626] hover:bg-[#B00003]' },
  warning: { icon: AlertTriangle, iconColor: '#B45309', iconBg: '#FFFBEB', button: 'bg-[#081774] hover:bg-[#131336]' },
  default: { icon: HelpCircle, iconColor: '#081774', iconBg: '#EEF0FB', button: 'bg-[#081774] hover:bg-[#131336]' },
} as const;

export function ConfirmHost() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    registerConfirmHost((next) => {
      lastFocus.current = document.activeElement;
      setPending((current) => {
        current?.resolve(false);
        return next;
      });
    });
    return () => registerConfirmHost(null);
  }, []);

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
    // Devolve o foco ao botão que abriu a confirmação.
    (lastFocus.current as HTMLElement | null)?.focus?.();
  };

  useEffect(() => {
    if (!pending) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const tone = TONES[pending?.tone ?? 'danger'];
  const Icon = tone.icon;

  return (
    <AnimatePresence>
      {pending && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60] p-4"
          onClick={() => close(false)}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={pending.description ? 'confirm-description' : undefined}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4" style={{ background: tone.iconBg }}>
              <Icon className="w-6 h-6" style={{ color: tone.iconColor }} aria-hidden="true" />
            </div>
            <h3 id="confirm-title" className="text-lg text-center mb-2 text-[#111827]" style={{ fontWeight: 700 }}>
              {pending.title}
            </h3>
            {pending.description && (
              <p id="confirm-description" className="text-sm text-[#6B7280] text-center mb-6">{pending.description}</p>
            )}
            <div className={`flex gap-3 ${pending.description ? '' : 'mt-6'}`}>
              <button
                ref={cancelRef}
                type="button"
                onClick={() => close(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-[#4B5563] hover:bg-gray-50"
                style={{ fontWeight: 500 }}
              >
                {pending.cancelLabel ?? 'Cancelar'}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={`flex-1 py-2.5 rounded-xl text-sm text-white ${tone.button}`}
                style={{ fontWeight: 600 }}
              >
                {pending.confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
