import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import type { LucideIcon } from 'lucide-react';
import { THEME_COLORS } from '../../constants/theme';
import { clearSession, useUserIdentity } from './session';

export interface AppShellNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface AppShellNavProps {
  items: AppShellNavItem[];
  currentPath: string;
  onNavigate: (view: string) => void;
  title: string;
  subtitle: string;
  isActiveItem?: (id: string, currentPath: string) => boolean;
  compact?: boolean;
}



/** Iniciais do usuário sobre o navy da marca: o mesmo avatar no cabeçalho e na barra lateral. */
export function UserAvatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={`${size === 'sm' ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm'} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}
      style={{ background: THEME_COLORS.blue }}
    >
      {initials}
    </span>
  );
}

export function AppShellNav({
  items,
  currentPath,
  onNavigate,
  title,
  subtitle,
  isActiveItem,
  compact = false,
}: AppShellNavProps) {
  const { displayName, initials, roleLabel } = useUserIdentity();

  const isActive = (id: string) => (isActiveItem ? isActiveItem(id, currentPath) : currentPath === id);

  const handleLogout = () => {
    clearSession();
    toast.success('Você saiu da sua conta.', { id: 'logout' });
    onNavigate('/login');
  };

  return (
    <div className="flex flex-col h-full">
      {!compact && (
        <div className="p-6" style={{ borderBottom: `1px solid ${THEME_COLORS.border}` }}>
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="" className="w-10 h-10 object-contain" />
            <div className="min-w-0">
              <div className="text-base font-bold truncate" style={{ color: THEME_COLORS.text }}>{title}</div>
              <div className="text-xs truncate" style={{ color: THEME_COLORS.muted }}>{subtitle}</div>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Navegação principal">
        {items.map(({ id, label, icon: Icon }) => {
          const active = isActive(String(id));
          return (
            <button
              key={String(id)}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${active ? '' : 'hover:bg-[#F8F6F6] hover:text-[#131336]'}`}
              style={{
                background: active ? `${THEME_COLORS.blue}10` : undefined,
                color: active ? THEME_COLORS.blue : THEME_COLORS.muted,
              }}
            >
              <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              <span className="text-sm" style={{ fontWeight: active ? 600 : 400 }}>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4" style={{ borderTop: `1px solid ${THEME_COLORS.border}` }}>
        <div className="flex items-center gap-3 pl-3 pr-1 py-1.5 rounded-xl" style={{ background: THEME_COLORS.surface }}>
          <UserAvatar initials={initials} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate" style={{ color: THEME_COLORS.text }}>{displayName}</div>
            <div className="text-xs truncate" style={{ color: THEME_COLORS.muted }}>{roleLabel}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#6C6C8C] hover:text-[#B00003] hover:bg-white flex-shrink-0"
            aria-label="Sair da conta"
            title="Sair"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
