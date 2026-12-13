import { useEffect, useState } from 'react';
import { fetchTeacherOverview, type TeacherOverviewDTO } from '../services/activityService';
import { notifyLoadError } from '../components/shared/activityStyles';

/** Números do painel e das análises do professor (uma chamada compartilhada). */
export function useTeacherOverview() {
  const [data, setData] = useState<TeacherOverviewDTO | null>(null);
  useEffect(() => {
    fetchTeacherOverview().then(setData).catch((e) => notifyLoadError(e, 'o resumo dos seus alunos'));
  }, []);
  return data;
}
