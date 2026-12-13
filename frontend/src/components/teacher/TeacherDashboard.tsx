import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, BookOpen, CheckCircle2, ClipboardList, Clock, FolderOpen, Star, Trophy, TrendingUp, Users,
  type LucideIcon,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { NavigationProps } from '../../App';
import { formatDate } from '../../services/activityService';
import { SkeletonBlock, StatsSkeleton } from '../shared/Skeletons';
import { primaryButtonClass } from '../shared/activityStyles';
import { useTeacherOverview } from '../../hooks/useTeacherOverview';
import { useUserIdentity } from '../shared/session';
import { AchievementMedal } from '../shared/achievements/AchievementUi';
import { unitLabel } from '../shared/achievements/achievementStyle';

export function StatCard({ icon: Icon, label, value, hint, color, bg }: {
  icon: LucideIcon; label: string; value: string | number; hint?: string; color: string; bg: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-4 lg:p-5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: bg }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div className="text-2xl mb-1" style={{ fontWeight: 700, color: '#111827' }}>{value}</div>
      <div className="text-sm text-[#6B7280]">{label}</div>
      {hint && <div className="text-xs text-[#9CA3AF] mt-1">{hint}</div>}
    </div>
  );
}

export function TeacherDashboard({ navigate }: NavigationProps) {
  const go = useNavigate();
  const data = useTeacherOverview();
  const { displayName } = useUserIdentity();
  const firstName = displayName.split(' ')[0];
  const chart = data?.weeklySubmissions.map((w) => ({ week: formatDate(w.weekStart), Entregas: w.submissions, Corrigidas: w.graded })) ?? [];

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl lg:text-2xl" style={{ fontWeight: 700, color: '#111827' }}>Olá, {firstName} 👋</h1>
          <p className="text-[#6B7280] text-sm mt-0.5">Aqui está o que está acontecendo com seus alunos.</p>
        </div>
        <button type="button" onClick={() => navigate('teacher/create-plan')} className={`${primaryButtonClass} self-start`}>
          <BookOpen className="w-4 h-4" aria-hidden="true" /> Novo plano de estudo
        </button>
      </div>

      {!data ? <StatsSkeleton count={8} /> : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          <StatCard icon={Users} label="Alunos" value={data.totalStudents} hint={`${data.studentsActiveThisWeek} acessaram esta semana`} color="#1E88E5" bg="#EFF6FF" />
          <StatCard icon={BookOpen} label="Planos de estudo" value={data.studyPlans} hint={`${data.publishedStudyPlans} publicados`} color="#42A5F5" bg="#F0F9FF" />
          <StatCard icon={ClipboardList} label="Atribuições" value={data.assignments} hint={`${data.activeAssignments} em andamento`} color="#F59E0B" bg="#FFFBEB" />
          <StatCard icon={Clock} label="Aguardando correção" value={data.pendingGrading} hint={`${data.submissions} entregas no total`} color="#EF4444" bg="#FEF2F2" />
          <StatCard icon={AlertTriangle} label="Precisam de atenção" value={data.attentionStudents.length} hint="sem acesso ou atrasados" color="#B45309" bg="#FFFBEB" />
          <StatCard icon={TrendingUp} label="Conclusão média" value={`${data.avgAssignmentCompletion}%`} hint="das atribuições" color="#22C55E" bg="#F0FDF4" />
          <StatCard icon={CheckCircle2} label="Nota média" value={`${data.avgActivityScore}%`} hint="nas atividades corrigidas" color="#1E88E5" bg="#EFF6FF" />
          <StatCard icon={FolderOpen} label="Atividades" value={data.activities} hint={`${data.publishedActivities} publicadas`} color="#8B5CF6" bg="#F5F3FF" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <h2 className="text-base font-semibold text-[#111827]">Entregas de atividades</h2>
          <p className="text-xs text-[#6B7280] mb-3">Últimas 8 semanas</p>
          {!data ? <SkeletonBlock className="h-56" /> : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip cursor={{ fill: '#F3F4F6' }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#6B7280' }} />
                  <Bar dataKey="Entregas" fill="#90B4E8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Corrigidas" fill="#081774" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2"><Star className="w-4 h-4 text-[#F59E0B]" /> Melhores alunos</h2>
          <p className="text-xs text-[#6B7280] mb-3">Por pontos</p>
          {!data ? <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-9" />)}</div>
            : data.topStudents.length === 0 ? <p className="text-sm text-[#9CA3AF]">Nenhum aluno ainda.</p> : (
              <ol className="space-y-2">
                {data.topStudents.map((s) => (
                  <li key={s.studentId} className="flex items-center gap-3 text-sm">
                    <span className="w-6 text-[#6B7280] font-bold">{s.rank}º</span>
                    <span className="flex-1 truncate text-[#111827]">{[s.firstName, s.lastName].filter(Boolean).join(' ') || s.username}</span>
                    <span className="text-xs text-[#6B7280]">🔥 {s.streak}d</span>
                    <span className="font-bold text-[#B45309]">{s.totalPoints}</span>
                  </li>
                ))}
              </ol>
            )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-[#111827]">Entregas recentes</h2>
            <button onClick={() => go('/teacher/activities')} className="text-sm text-[#1E88E5] font-semibold">Atividades</button>
          </div>
          {!data ? <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-12" />)}</div>
            : data.recentSubmissions.length === 0 ? <p className="text-sm text-[#9CA3AF]">Nenhuma entrega ainda.</p> : (
              <ul className="divide-y divide-gray-100">
                {data.recentSubmissions.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => go(`/teacher/activities/${s.topicId}`)} className="w-full text-left py-2.5 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: '#1E88E5' }}>
                        {(s.studentName || '?')[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#111827] truncate">{s.studentName}</div>
                        <div className="text-xs text-[#6B7280] truncate">{s.activityTitle}</div>
                      </div>
                      {s.status === 'GRADED'
                        ? <span className="text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />{s.score}/{s.maxScore}</span>
                        : <span className="text-xs font-semibold text-[#B45309]">Corrigir</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>

        <section className="bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2"><TrendingUp className="w-4 h-4 text-[#1E88E5]" /> Atribuições</h2>
            <button onClick={() => go('/teacher/assignments')} className="text-sm text-[#1E88E5] font-semibold">Ver todas</button>
          </div>
          {!data ? <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-10" />)}</div>
            : data.assignmentProgress.length === 0 ? (
              <div className="text-sm text-[#9CA3AF] space-y-2">
                <p>Nenhuma atribuição ainda.</p>
                <button onClick={() => go('/teacher/activities')} className="inline-flex items-center gap-1.5 text-[#1E88E5] font-semibold"><FolderOpen className="w-4 h-4" /> Montar atividades</button>
              </div>
            ) : (
              <ul className="space-y-3">
                {data.assignmentProgress.slice(0, 6).map((a) => (
                  <li key={a.id} className="text-sm">
                    <div className="flex justify-between gap-2 mb-1">
                      <span className="truncate text-[#111827] font-medium">{a.title}</span>
                      <span className="text-xs text-[#6B7280] whitespace-nowrap">{a.completed}/{a.students} concluíram · até {formatDate(a.dueDate)}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div className="h-2 rounded-full bg-[#1E88E5]" style={{ width: `${a.avgPercentage}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]" aria-labelledby="attention-title">
          <div className="flex items-center justify-between mb-1">
            <h2 id="attention-title" className="text-base font-semibold text-[#111827] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#B45309]" aria-hidden="true" /> Precisam de atenção
            </h2>
            <button onClick={() => go('/teacher/students')} className="text-sm text-[#1E88E5] font-semibold">Alunos</button>
          </div>
          <p className="text-xs text-[#6B7280] mb-3">Sem acesso há 7+ dias, prazo vencido ou atrasados no plano</p>
          {!data ? <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-12" />)}</div>
            : data.attentionStudents.length === 0 ? <p className="text-sm text-[#9CA3AF]">Todos os alunos estão em dia.</p> : (
              <ul className="divide-y divide-gray-100">
                {data.attentionStudents.map((s) => (
                  <li key={s.studentId}>
                    <button onClick={() => go(`/teacher/students/${s.studentId}`)} className="w-full text-left py-2.5 flex items-start gap-3">
                      <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold bg-[#FFFBEB] text-[#B45309] flex-shrink-0" aria-hidden="true">
                        {(s.studentName || '?')[0].toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#111827] truncate">{s.studentName}</div>
                        <ul className="text-xs text-[#6B7280] space-y-0.5 mt-0.5">
                          {s.reasons.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>

        <section className="bg-white rounded-2xl p-5 border border-gray-50 shadow-[0_2px_16px_rgba(0,0,0,0.06)]" aria-labelledby="student-achievements-title">
          <h2 id="student-achievements-title" className="text-base font-semibold text-[#111827] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#A16207]" aria-hidden="true" /> Conquistas recentes dos alunos
          </h2>
          <p className="text-xs text-[#6B7280] mb-3">Metas que seus alunos bateram</p>
          {!data ? <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonBlock key={i} className="h-12" />)}</div>
            : data.recentAchievements.length === 0 ? <p className="text-sm text-[#9CA3AF]">Nenhuma conquista ainda.</p> : (
              <ul className="divide-y divide-gray-100">
                {data.recentAchievements.map((a) => (
                  <li key={`${a.studentId}-${a.code}-${a.level}`}>
                    <button onClick={() => go(`/teacher/students/${a.studentId}`)} className="w-full text-left py-2.5 flex items-center gap-3">
                      <AchievementMedal icon={a.icon} level={a.level} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[#111827] truncate"><strong className="font-semibold">{a.studentName}</strong> · {a.title} {a.tier}</div>
                        <div className="text-xs text-[#6B7280]">{unitLabel(a.target, a.unit)}</div>
                      </div>
                      <time className="text-xs text-[#9CA3AF] whitespace-nowrap" dateTime={a.unlockedAt}>{formatDate(a.unlockedAt)}</time>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}
