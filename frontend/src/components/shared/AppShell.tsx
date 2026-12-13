import { Suspense, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { DetailSkeleton } from './Skeletons';
import { AppShellNav, UserAvatar, type AppShellNavItem } from './AppShellNav';
import { fullName, setSessionIdentity, useUserIdentity } from './session';
import { fetchAccount } from '../../services/accountService';
import { BRAND_NAME, THEME_COLORS } from '../../constants/theme';

/** Curva de gaveta (estilo iOS): sai rápido e assenta devagar. */
const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;

export interface AppShellProps {
  items: AppShellNavItem[];
  portalLabel: string;
  profilePath: string;
  isActiveItem: (id: string, path: string) => boolean;
  getPageTitle: (path: string) => string;
}

const todayLabel = () =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

/**
 * Estrutura comum dos portais do professor e do aluno: barra lateral fixa no desktop,
 * gaveta no mobile, cabeçalho com a seção atual, a data de hoje e o perfil.
 */
export function AppShell({ items, portalLabel, profilePath, isActiveItem, getPageTitle }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { initials, displayName } = useUserIdentity();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;
  const pageTitle = getPageTitle(currentPath);

  // Esc fecha a gaveta (controle e liberdade do usuário).
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  // Nome e sobrenome no menu (o login só devolve o nome de usuário).
  useEffect(() => {
    fetchAccount()
      .then((a) => setSessionIdentity({ displayName: fullName(a.firstName, a.lastName) || null }))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    document.title = `${pageTitle} · ${BRAND_NAME}`;
  }, [pageTitle]);

  const go = (view: string) => {
    navigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: THEME_COLORS.surface }}>
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 shadow-[2px_0_20px_rgba(0,0,0,0.04)] z-20">
        <AppShellNav
          items={items}
          currentPath={currentPath}
          onNavigate={go}
          title={BRAND_NAME}
          subtitle={portalLabel}
          isActiveItem={isActiveItem}
        />
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-0 bg-black/40 z-30"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%', transition: { duration: 0.2, ease: DRAWER_EASE } }}
              transition={{ duration: 0.32, ease: DRAWER_EASE }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white z-40 shadow-2xl flex flex-col"
            >
              <div className="pl-5 pr-3 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <img src="/logo.svg" alt="" className="w-8 h-8 object-contain" />
                  <div className="min-w-0">
                    <div className="text-base font-bold truncate" style={{ color: THEME_COLORS.text }}>{BRAND_NAME}</div>
                    <div className="text-xs truncate" style={{ color: THEME_COLORS.muted }}>{portalLabel}</div>
                  </div>
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-xl text-[#6C6C8C] hover:bg-[#F8F6F6]"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <AppShellNav
                  items={items}
                  currentPath={currentPath}
                  onNavigate={go}
                  title=""
                  subtitle=""
                  compact
                  isActiveItem={isActiveItem}
                />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-gray-100 px-4 lg:px-6 py-3 flex items-center gap-3 z-10 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden -ml-2 w-10 h-10 flex items-center justify-center rounded-xl text-[#6C6C8C] hover:text-[#131336] hover:bg-[#F8F6F6]"
            aria-label="Abrir menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="text-sm truncate lg:hidden" style={{ fontWeight: 600, color: THEME_COLORS.text }}>{pageTitle}</div>
            <div className="hidden lg:block text-sm first-letter:uppercase" style={{ color: THEME_COLORS.muted }}>
              <time dateTime={new Date().toISOString().slice(0, 10)}>{todayLabel()}</time>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(profilePath)}
            className="rounded-full"
            aria-label={`Abrir perfil de ${displayName}`}
            title="Perfil"
          >
            <UserAvatar initials={initials} />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">
          {/* Só animação de entrada: com AnimatePresence + exit, o Outlet renderizava a nova página duas vezes. */}
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="h-full"
          >
            <Suspense fallback={<div className="p-4 lg:p-6 max-w-6xl mx-auto"><DetailSkeleton /></div>}>
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
