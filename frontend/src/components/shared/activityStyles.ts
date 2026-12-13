/** Estilos, classes e utilitários compartilhados (sem componentes: mantém o Fast Refresh). */
import { toast } from 'sonner';
import {
  BookOpen, ClipboardCheck, Gamepad2, GraduationCap, HelpCircle, NotebookPen, PenLine, PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import type { ActivityCategory, ActivityType } from '../../services/activityService';

export const TYPE_STYLE: Record<ActivityType, { icon: LucideIcon; color: string; bg: string }> = {
  EXPLANATION: { icon: BookOpen, color: '#1E88E5', bg: '#EFF6FF' },
  VIDEO: { icon: PlayCircle, color: '#8B5CF6', bg: '#F5F3FF' },
  WRITING_EXERCISE: { icon: PenLine, color: '#0EA5E9', bg: '#F0F9FF' },
  WORDWALL_GAME: { icon: Gamepad2, color: '#F97316', bg: '#FFF7ED' },
  NOTEBOOK_EXERCISE: { icon: NotebookPen, color: '#22C55E', bg: '#F0FDF4' },
  QUIZ: { icon: HelpCircle, color: '#F59E0B', bg: '#FFFBEB' },
  KNOWLEDGE_TEST: { icon: ClipboardCheck, color: '#EF4444', bg: '#FEF2F2' },
};

export const CATEGORY_STYLE: Record<ActivityCategory, { color: string; bg: string; icon: LucideIcon }> = {
  GRAMMAR: { color: '#081774', bg: '#EEF0FB', icon: BookOpen },
  VOCABULARY: { color: '#16A34A', bg: '#F0FDF4', icon: GraduationCap },
  SKILLS: { color: '#B45309', bg: '#FFFBEB', icon: PenLine },
};


/** Botão de ação principal: navy da marca (o mesmo de "Nova pasta" e "Entrar"). */
export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#081774] hover:bg-[#131336] disabled:opacity-60 disabled:cursor-not-allowed';

/** Abas/filtros em pílula: ativo em navy, inativo contornado (padrão da tela Atividades). */
export function pillTabClass(active: boolean) {
  return `px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors ${
    active ? 'bg-[#081774] text-white border-[#081774]' : 'bg-white text-[#6B7280] border-gray-200 hover:border-[#081774] hover:text-[#131336]'
  }`;
}

/** "1 dia" / "3 dias": evita "1 days" e "1 plans". */
export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export const inputClass =
  'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#1E88E5] focus:ring-2 focus:ring-[#1E88E5]/10';

export function errorText(error: unknown, fallback = 'Algo deu errado.') {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Aviso de falha ao carregar dados de uma tela. O id evita uma pilha de toasts iguais
 * quando várias chamadas da mesma página falham juntas (ex.: servidor fora do ar).
 */
export function notifyLoadError(error?: unknown, what = 'os dados desta tela') {
  const detail = error instanceof Error && error.message ? ` ${error.message}` : '';
  toast.error(`Não foi possível carregar ${what}.`, { id: 'load-error', description: detail.trim() || undefined });
}
