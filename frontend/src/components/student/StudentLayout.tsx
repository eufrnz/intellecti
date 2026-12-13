import { motion } from 'motion/react';
import { Home, ClipboardList, TrendingUp, User, BarChart2, FolderOpen, Trophy, Settings } from 'lucide-react';
import { useAchievementNotifier } from '../../hooks/useAchievementNotifier';
import { Outlet, useLocation } from 'react-router-dom';
import { AppShell } from '../shared/AppShell';

const sideNavItems = [
  { id: '/student/dashboard', label: 'Painel', icon: Home },
  { id: '/student/assignment', label: 'Minhas tarefas', icon: ClipboardList },
  { id: '/student/activities', label: 'Atividades', icon: FolderOpen },
  { id: '/student/progress', label: 'Progresso', icon: TrendingUp },
  { id: '/student/grades', label: 'Notas', icon: BarChart2 },
  { id: '/student/achievements', label: 'Conquistas', icon: Trophy },
  { id: '/student/profile', label: 'Perfil', icon: User },
  { id: '/student/account', label: 'Minha conta', icon: Settings },
];

function getPageTitle(path: string) {
  if (path.startsWith('/student/assignment')) return 'Minhas tarefas';
  if (path.startsWith('/student/activities')) return 'Atividades';
  if (path === '/student/dashboard') return 'Painel';
  if (path === '/student/progress') return 'Progresso';
  if (path === '/student/grades') return 'Notas';
  if (path === '/student/profile') return 'Perfil';
  if (path === '/student/achievements') return 'Conquistas';
  if (path === '/student/account') return 'Minha conta';
  return 'Portal do aluno';
}

function isActiveItem(id: string, path: string) {
  return path === id || (id !== '/student/dashboard' && path.startsWith(`${id}/`));
}

export function StudentLayout() {
  const location = useLocation();
  const currentPath = location.pathname;
  useAchievementNotifier();

  const isLearnMode = ['/student/lesson', '/student/quiz', '/student/exercise'].some((route) => currentPath.startsWith(route));

  if (isLearnMode) {
    return (
      <div className="h-screen bg-[#F8F6F6] overflow-hidden">
        {/* Só animação de entrada: com AnimatePresence + exit, o Outlet renderizava a nova página duas vezes. */}
        <motion.div
          key={currentPath}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="h-full"
        >
          <Outlet />
        </motion.div>
      </div>
    );
  }

  return (
    <AppShell
      items={sideNavItems}
      portalLabel="Portal do aluno"
      profilePath="/student/profile"
      isActiveItem={isActiveItem}
      getPageTitle={getPageTitle}
    />
  );
}
