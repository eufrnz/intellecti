import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { fetchMyAchievements, markAchievementsSeen } from '../services/achievementService';

/** Intervalo mínimo entre duas verificações (a navegação entre telas dispara a checagem). */
const MIN_INTERVAL_MS = 20_000;
export const ACHIEVEMENTS_CHANGED_EVENT = 'intellecti:achievements';

/**
 * Verifica conquistas novas ao entrar no portal do aluno e ao navegar entre telas
 * (no máximo a cada 20 s) e mostra um aviso para cada uma, marcando-as como vistas.
 */
export function useAchievementNotifier() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const lastCheck = useRef(0);

  useEffect(() => {
    const now = Date.now();
    if (now - lastCheck.current < MIN_INTERVAL_MS) return;
    lastCheck.current = now;

    // Sem "cancelar" no cleanup: o layout continua montado e, no StrictMode (dev), o efeito roda duas vezes;
    // a segunda é barrada pelo intervalo mínimo, então a primeira precisa terminar e mostrar o aviso.
    fetchMyAchievements()
      .then((data) => {
        const fresh = data.unlocked.filter((a) => !a.seen);
        if (fresh.length === 0) return;
        const open = { label: 'Ver', onClick: () => navigate('/student/achievements') };
        if (fresh.length > 3) {
          toast.success(`Você desbloqueou ${fresh.length} conquistas!`, {
            id: 'achievements', duration: 8000, description: fresh.slice(0, 3).map((a) => `${a.title} · ${a.tier}`).join(', ') + '…', action: open,
          });
        } else {
          fresh.forEach((a) => toast.success(`Nova conquista: ${a.title} · ${a.tier}`, {
            id: `achievement-${a.id}`, duration: 8000, description: 'Continue assim para chegar ao próximo nível.', action: open,
          }));
        }
        window.dispatchEvent(new Event(ACHIEVEMENTS_CHANGED_EVENT));
        return markAchievementsSeen();
      })
      // Conquistas são um extra: uma falha aqui não deve interromper o estudo com mensagens de erro.
      .catch(() => undefined);
  }, [pathname, navigate]);
}
