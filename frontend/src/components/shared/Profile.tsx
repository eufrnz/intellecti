import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, LogOut, Mail, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchMyAchievements, type AchievementsDTO } from '../../services/achievementService';
import { AchievementTile } from './achievements/AchievementUi';
import { toast } from 'sonner';
import type { NavigationProps } from '../../App';
import { BRAND_NAME, GRADIENTS, THEME_COLORS } from '../../constants/theme';
import { SkeletonBlock } from './Skeletons';
import { errorText } from './activityStyles';
import {
  fetchStudentMe, fetchTeacherMe, type StudentResponseGetAllDTO, type TeacherResponseGetMeDTO,
} from '../../services/userService';
import {
  fetchTeacherOverview, studentActivities, type PointsDTO, type TeacherOverviewDTO,
} from '../../services/activityService';

interface ProfileProps extends NavigationProps {
  role: 'teacher' | 'student';
}

/** Perfil com os dados do próprio usuário logado (nunca de outro usuário). */
export function Profile({ role, navigate }: ProfileProps) {
  const [student, setStudent] = useState<StudentResponseGetAllDTO | null>(null);
  const [teacher, setTeacher] = useState<TeacherResponseGetMeDTO | null>(null);
  const [points, setPoints] = useState<PointsDTO | null>(null);
  const [achievements, setAchievements] = useState<AchievementsDTO | null>(null);
  const go = useNavigate();
  const [overview, setOverview] = useState<TeacherOverviewDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = role === 'teacher'
      ? Promise.all([fetchTeacherMe().then(setTeacher), fetchTeacherOverview().then(setOverview)])
      : Promise.all([
          fetchStudentMe().then(setStudent),
          studentActivities.points().then(setPoints),
          fetchMyAchievements().then(setAchievements),
        ]);
    load.catch((e) => toast.error(errorText(e, 'Erro ao carregar o perfil.'))).finally(() => setLoading(false));
  }, [role]);

  const username = (role === 'teacher' ? teacher?.username : student?.username) ?? '';
  const email = (role === 'teacher' ? teacher?.email : student?.email) ?? '';
  const fullName = role === 'student'
    ? [student?.firstName, student?.lastName].filter(Boolean).join(' ')
    : [teacher?.firstName, teacher?.lastName].filter(Boolean).join(' ');
  const initials = useMemo(() => (fullName || username || 'U').split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase(), [fullName, username]);
  const color = role === 'teacher' ? THEME_COLORS.blue : THEME_COLORS.blueDark;

  const stats = role === 'teacher'
    ? [
        { label: 'Alunos', value: overview?.totalStudents ?? 0 },
        { label: 'Planos de estudo', value: overview?.studyPlans ?? 0 },
        { label: 'Atividades', value: overview?.activities ?? 0 },
      ]
    : [
        { label: 'Dias seguidos', value: `${student?.streak ?? 0}d` },
        { label: 'Atividades corrigidas', value: points?.gradedActivities ?? 0 },
        { label: 'Pontos', value: points?.totalPoints ?? 0 },
      ];


  if (loading) {
    return <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-4"><SkeletonBlock className="h-48" /><SkeletonBlock className="h-32" /><SkeletonBlock className="h-32" /></div>;
  }

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
        <div className="h-24" style={{ background: GRADIENTS.brand }} />
        <div className="px-5 pb-5">
          <div className="-mt-8 mb-4">
            <div className="w-16 h-16 rounded-2xl border-4 border-white flex items-center justify-center text-2xl text-white shadow-lg"
                 style={{ background: color, fontWeight: 800 }}>
              {initials}
            </div>
          </div>
          <h1 className="text-xl font-bold text-[#111827]">{fullName || username}</h1>
          <p className="text-sm text-[#6B7280]">@{username} · {role === 'teacher' ? 'Professor(a)' : 'Aluno(a)'}</p>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-[#9CA3AF]">
            <BookOpen className="w-3.5 h-3.5" /> Membro do {BRAND_NAME}
            {points && role === 'student' && <span>· {points.rank}º no ranking</span>}
          </div>
          <div className="flex gap-6 mt-4 pt-4 border-t border-gray-100">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-lg font-bold text-[#111827]">{s.value}</div>
                <div className="text-xs text-[#6B7280]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
        <h2 className="text-base font-semibold text-[#111827] mb-3">Informações pessoais</h2>
        <div className="divide-y divide-gray-50">
          {[
            ...(fullName ? [{ icon: User, label: 'Nome', value: fullName }] : []),
            { icon: User, label: 'Usuário', value: `@${username}` },
            { icon: Mail, label: 'E-mail', value: email },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 py-2.5">
              <Icon className="w-4 h-4 text-[#9CA3AF]" />
              <div>
                <div className="text-xs text-[#6B7280]">{label}</div>
                <div className="text-sm font-medium text-[#111827]">{value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {role === 'student' && achievements && (
        <div className="bg-white rounded-2xl p-5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-[#A16207]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#111827]">Conquistas</h2>
            <span className="text-xs px-2 py-0.5 rounded-lg bg-[#FFFBEB] text-[#A16207] font-semibold">{achievements.totalLevels} níveis</span>
            <button onClick={() => go('/student/achievements')} className="ml-auto text-sm text-[#1E88E5] font-semibold">Ver todas</button>
          </div>
          <ul className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {achievements.families.map((f) => (
              <li key={f.code}><AchievementTile family={f} /></li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={() => go(role === 'teacher' ? '/teacher/account' : '/student/account')}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-gray-200 text-sm text-[#374151] hover:bg-white hover:border-[#081774] hover:text-[#081774]"
      >
        <Settings className="w-4 h-4" aria-hidden="true" /> Editar dados e senha
      </button>

      <button
        onClick={() => { toast.success('Você saiu da sua conta.', { id: 'logout' }); navigate('login'); }}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-gray-200 text-sm text-[#6B7280] hover:bg-[#FEF2F2] hover:border-[#EF4444] hover:text-[#EF4444] transition-all"
      >
        <LogOut className="w-4 h-4" /> Sair
      </button>
    </div>
  );
}
