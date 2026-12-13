/** Ícones e cores das conquistas (sem componentes: mantém o Fast Refresh). */
import {
  Award, BookOpen, CalendarCheck, CalendarDays, Flame, PenLine, Star, Target, Trophy, type LucideIcon,
} from 'lucide-react';

export const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  flame: Flame,
  calendar: CalendarDays,
  target: Target,
  star: Star,
  pen: PenLine,
  award: Award,
  book: BookOpen,
  trophy: Trophy,
  'calendar-check': CalendarCheck,
};

export function achievementIcon(icon: string): LucideIcon {
  return ACHIEVEMENT_ICONS[icon] ?? Trophy;
}

/** Cor do nível: Bronze, Prata, Ouro, Platina, Diamante, Mestre e Lenda (7+). Nível 0 = bloqueado. */
export function tierColors(level: number): { color: string; bg: string; ring: string } {
  if (level <= 0) return { color: '#9CA3AF', bg: '#F3F4F6', ring: '#E5E7EB' };
  const tiers = [
    { color: '#9A4A12', bg: '#FDEBD8', ring: '#E8B387' }, // Bronze
    { color: '#475569', bg: '#EEF2F6', ring: '#B8C2CF' }, // Prata
    { color: '#A16207', bg: '#FEF6C7', ring: '#EAC54F' }, // Ouro
    { color: '#0E7490', bg: '#E3F8FB', ring: '#7FD3E1' }, // Platina
    { color: '#6D28D9', bg: '#F1EBFE', ring: '#C4B0F5' }, // Diamante
    { color: '#B00003', bg: '#FDECEC', ring: '#F29B9B' }, // Mestre
  ];
  return tiers[level - 1] ?? { color: '#081774', bg: '#E9ECFA', ring: '#8C97E0' }; // Lenda
}

/** "1 dia seguido" / "7 dias seguidos": usa a unidade da família, ajustando o singular mais comum. */
export function unitLabel(value: number, unit: string) {
  if (value !== 1) return `${value} ${unit}`;
  const singular = unit
    .replace(/^dias /, 'dia ').replace(/seguidos$/, 'seguido')
    .replace(/^pontos$/, 'ponto')
    .replace(/^metas semanais$/, 'meta semanal')
    .replace(/^atividades entregues$/, 'atividade entregue')
    .replace(/^notas máximas$/, 'nota máxima')
    .replace(/^conteúdos concluídos$/, 'conteúdo concluído')
    .replace(/^planos concluídos$/, 'plano concluído')
    .replace(/^semanas de revisão$/, 'semana de revisão');
  return `${value} ${singular}`;
}
