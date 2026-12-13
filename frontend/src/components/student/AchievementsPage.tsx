import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { fetchMyAchievements, type AchievementsDTO } from '../../services/achievementService';
import { fetchStudentMe } from '../../services/userService';
import { AchievementFamilyCard, UnlockedList, WeeklyGoalCard } from '../shared/achievements/AchievementUi';
import { SkeletonBlock } from '../shared/Skeletons';
import { notifyLoadError } from '../shared/activityStyles';

/** Conquistas do aluno: níveis infinitos por família, meta semanal dinâmica e histórico. */
export function AchievementsPage() {
  const [data, setData] = useState<AchievementsDTO | null>(null);
  const [loggedDays, setLoggedDays] = useState<string[]>([]);

  useEffect(() => {
    fetchMyAchievements().then(setData).catch((e) => notifyLoadError(e, 'suas conquistas'));
    fetchStudentMe().then((me) => setLoggedDays(me.loggedDays ?? [])).catch(() => undefined);
  }, []);

  const unlockedFamilies = data?.families.filter((f) => f.level > 0).length ?? 0;
  // Mais perto de subir de nível primeiro: mostra o que vale a pena perseguir agora.
  const families = [...(data?.families ?? [])].sort((a, b) => {
    const pa = (a.value - a.previousTarget) / Math.max(1, a.nextTarget - a.previousTarget);
    const pb = (b.value - b.previousTarget) / Math.max(1, b.nextTarget - b.previousTarget);
    return pb - pa;
  });

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Conquistas</h1>
          <p className="text-sm text-[#6B7280]">Cada conquista tem níveis sem fim: ao chegar num nível, o próximo já fica disponível.</p>
        </div>
        {data && (
          <div className="flex items-center gap-3 bg-white rounded-2xl border border-gray-100 px-4 py-3">
            <Trophy className="w-6 h-6 text-[#A16207]" aria-hidden="true" />
            <div>
              <div className="text-xl font-bold text-[#111827] tabular-nums">{data.totalLevels}</div>
              <div className="text-xs text-[#6B7280]">níveis conquistados em {unlockedFamilies} de {data.families.length} categorias</div>
            </div>
          </div>
        )}
      </header>

      {!data ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-36" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-28" />)}
          </div>
        </div>
      ) : (
        <>
          <WeeklyGoalCard goal={data.weeklyGoal} loggedDays={loggedDays} />

          <section aria-labelledby="families-title" className="space-y-3">
            <h2 id="families-title" className="text-base font-semibold text-[#111827]">Próximos níveis</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {families.map((f) => <AchievementFamilyCard key={f.code} family={f} />)}
            </div>
          </section>

          <section className="bg-white rounded-2xl p-5 border border-gray-100">
            <h2 className="text-base font-semibold text-[#111827] mb-2">Histórico</h2>
            <UnlockedList items={data.unlocked} />
          </section>
        </>
      )}
    </div>
  );
}
