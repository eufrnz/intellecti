/**
 * Confirmação no lugar de window.confirm(). Monte <ConfirmHost /> uma vez (main.tsx)
 * e chame `await confirmAction({...})` de qualquer lugar.
 */
export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger: ação destrutiva (vermelho). warning: aviso antes de seguir. default: confirmação neutra. */
  tone?: 'danger' | 'warning' | 'default';
}

export interface PendingConfirm extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

let pushConfirm: ((pending: PendingConfirm) => void) | null = null;

/** Usado só pelo <ConfirmHost />: registra quem exibe as confirmações. */
export function registerConfirmHost(push: ((pending: PendingConfirm) => void) | null) {
  pushConfirm = push;
}

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!pushConfirm) {
      // Sem host montado: nunca execute uma ação destrutiva sem confirmação.
      resolve(false);
      return;
    }
    pushConfirm({ ...options, resolve });
  });
}
