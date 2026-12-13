import { apiRequest } from './http';

/** Uma família de conquistas com níveis infinitos (o próximo alvo sempre existe). */
export interface AchievementFamilyDTO {
  code: string;
  title: string;
  description: string;
  unit: string;
  icon: string;
  value: number;
  /** 0 = nada desbloqueado ainda. */
  level: number;
  tier: string;
  previousTarget: number;
  nextTarget: number;
  nextLevel: number;
  nextTier: string;
}

export interface UnlockedAchievementDTO {
  id: string;
  code: string;
  title: string;
  icon: string;
  level: number;
  tier: string;
  target: number;
  unit: string;
  unlockedAt: string;
  seen: boolean;
}

export interface WeeklyGoalDTO {
  weekStart: string;
  goal: number;
  done: number;
  achieved: boolean;
  weeksAchieved: number;
}

export interface AchievementsDTO {
  totalLevels: number;
  weeklyGoal: WeeklyGoalDTO;
  families: AchievementFamilyDTO[];
  unlocked: UnlockedAchievementDTO[];
}

export interface RecentAchievementDTO {
  studentId: string;
  studentName: string;
  code: string;
  title: string;
  icon: string;
  level: number;
  tier: string;
  target: number;
  unit: string;
  unlockedAt: string;
}

export function fetchMyAchievements(): Promise<AchievementsDTO> {
  return apiRequest<AchievementsDTO>('/student/achievements', { errorMessage: 'Não foi possível carregar suas conquistas.' });
}

export function markAchievementsSeen(): Promise<void> {
  return apiRequest('/student/achievements/seen', { method: 'POST', errorMessage: 'Não foi possível atualizar as conquistas.' });
}

/** Progresso (0–100) entre o alvo do nível atual e o do próximo. */
export function familyProgress(f: AchievementFamilyDTO) {
  const span = f.nextTarget - f.previousTarget;
  if (span <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(((f.value - f.previousTarget) / span) * 100)));
}
