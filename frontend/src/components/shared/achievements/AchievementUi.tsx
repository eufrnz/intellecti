import { createElement } from 'react';
import { Check } from 'lucide-react';
import type { AchievementFamilyDTO, UnlockedAchievementDTO, WeeklyGoalDTO } from '../../../services/achievementService';
import { familyProgress } from '../../../services/achievementService';
import { formatDate } from '../../../services/activityService';
import { achievementIcon, tierColors, unitLabel } from './achievementStyle';
import { HoverCard } from '../HoverCard';

/** Medalha redonda com o ícone da família na cor do nível. */
export function AchievementMedal({ icon, level, size = 'md' }: { icon: string; level: number; size?: 'sm' | 'md' | 'lg' }) {
  const { color, bg, ring } = tierColors(level);
  const box = size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-9 h-9' : 'w-12 h-12';
  const glyph = size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
  return (
    <span className={`relative ${box} rounded-full flex items-center justify-center flex-shrink-0`}
          style={{ background: bg, boxShadow: `inset 0 0 0 2px ${ring}` }} aria-hidden="true">
      {createElement(achievementIcon(icon), { className: glyph, style: { color } })}
      {level > 0 && size !== 'sm' && (
        <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center tabular-nums"
              style={{ background: color, boxShadow: '0 0 0 2px #fff' }}>
          {level}
        </span>
      )}
    </span>
  );
}

/** Conteúdo do cartão flutuante de uma família: o que é, nível atual e quanto falta para o próximo. */
export function AchievementInfo({ family }: { family: AchievementFamilyDTO }) {
  const progress = familyProgress(family);
  const current = tierColors(family.level);
  const next = tierColors(family.nextLevel);
  const missing = Math.max(0, family.nextTarget - family.value);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <AchievementMedal icon={family.icon} level={family.level} />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[#111827] leading-tight">{family.title}</div>
          <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-md"
                style={{ background: current.bg, color: family.level > 0 ? current.color : '#6B7280' }}>
            {family.level > 0 ? `Nível ${family.level} · ${family.tier}` : 'Ainda bloqueada'}
          </span>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[#4B5563]">{family.description}</p>
      <div>
        <div className="flex justify-between text-[11px] text-[#6B7280] tabular-nums mb-1">
          <span>{unitLabel(family.value, family.unit)}</span>
          <span>meta: {family.nextTarget}</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div className="h-1.5 rounded-full" style={{ width: `${progress}%`, background: next.color }} />
        </div>
      </div>
      <p className="text-xs text-[#111827]">
        {missing === 0 ? 'Pronto para subir de nível!' : <>Falta {unitLabel(missing, family.unit)} para <strong style={{ color: next.color }}>{family.nextTier}</strong>.</>}
      </p>
    </div>
  );
}

/** Medalha com nome e nível; ao passar o mouse, tocar ou focar, mostra o cartão com os detalhes. */
export function AchievementTile({ family }: { family: AchievementFamilyDTO }) {
  return (
    <HoverCard
      label={`${family.title}: ${family.level > 0 ? family.tier : 'bloqueada'}. Ver detalhes`}
      content={<AchievementInfo family={family} />}
      className="w-full flex flex-col items-center gap-1.5 p-1.5 text-center transition-colors duration-150 hover:bg-[#F8F6F6] active:scale-[0.97] [transition-property:background-color,transform]"
    >
      <AchievementMedal icon={family.icon} level={family.level} />
      <span className="text-[11px] leading-tight font-medium text-[#374151]">{family.title}</span>
      <span className="text-[10px] text-[#9CA3AF]">{family.level > 0 ? family.tier : 'Bloqueada'}</span>
    </HoverCard>
  );
}

/** Cartão de uma família: nível atual, barra até o próximo nível e o que falta. */
export function AchievementFamilyCard({ family }: { family: AchievementFamilyDTO }) {
  const progress = familyProgress(family);
  const { color } = tierColors(family.level);
  const missing = Math.max(0, family.nextTarget - family.value);
  return (
    <article className="bg-white rounded-2xl p-4 border border-gray-100 flex gap-4">
      <AchievementMedal icon={family.icon} level={family.level} />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#111827] truncate">{family.title}</h3>
          <span className="text-xs font-semibold whitespace-nowrap" style={{ color: family.level > 0 ? color : '#9CA3AF' }}>
            {family.level > 0 ? family.tier : 'Bloqueada'}
          </span>
        </div>
        <p className="text-xs text-[#6B7280] mt-0.5">{family.description}</p>
        <div className="mt-2.5 w-full bg-gray-100 rounded-full h-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
             aria-label={`${family.title}: ${progress}% até o nível ${family.nextTier}`}>
          <div className="h-2 rounded-full transition-[width] duration-500" style={{ width: `${progress}%`, background: tierColors(family.nextLevel).color }} />
        </div>
        <div className="flex justify-between gap-2 mt-1 text-[11px] text-[#6B7280] tabular-nums">
          <span>{unitLabel(family.value, family.unit)}</span>
          <span>Faltam {missing} para {family.nextTier}</span>
        </div>
      </div>
    </article>
  );
}

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** Meta da semana: dias de estudo necessários (meta dinâmica) e quantos já foram cumpridos. */
export function WeeklyGoalCard({ goal, loggedDays, compact = false }: { goal: WeeklyGoalDTO; loggedDays?: string[]; compact?: boolean }) {
  const start = new Date(`${goal.weekStart}T00:00:00`);
  const days = new Set(loggedDays ?? []);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayIso = iso(new Date());
  const pct = Math.min(100, Math.round((goal.done / goal.goal) * 100));
  return (
    <section className={`bg-white rounded-2xl border border-gray-100 ${compact ? 'p-4' : 'p-5'}`} aria-label="Meta da semana">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">Meta da semana</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Estudar {goal.goal} {goal.goal === 1 ? 'dia' : 'dias'} até domingo. A meta se ajusta ao seu ritmo.
          </p>
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-lg whitespace-nowrap ${goal.achieved ? 'bg-[#F0FDF4] text-[#15803D]' : 'bg-[#EEF0FB] text-[#081774]'}`}>
          {goal.achieved ? 'Meta batida!' : `${goal.done}/${goal.goal} dias`}
        </span>
      </div>
      {loggedDays && (
        <ol className="grid grid-cols-7 gap-1.5 mt-4">
          {WEEKDAYS.map((label, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            const key = iso(d);
            const done = days.has(key);
            const isToday = key === todayIso;
            return (
              <li key={key} className="flex flex-col items-center gap-1">
                <HoverCard
                  width={190}
                  label={`${formatDate(key)}: ${done ? 'estudou' : 'sem estudo'}`}
                  className="rounded-full"
                  content={
                    <div className="text-xs">
                      <div className="font-semibold text-[#111827] first-letter:uppercase">
                        {d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}
                      </div>
                      <div className={`mt-1 ${done ? 'text-[#15803D]' : 'text-[#6B7280]'}`}>
                        {done ? 'Você estudou neste dia.' : isToday ? 'Entre hoje para contar na meta.' : 'Sem estudo neste dia.'}
                      </div>
                    </div>
                  }
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${done ? 'bg-[#081774] text-white' : 'bg-gray-100 text-[#9CA3AF]'} ${isToday ? 'ring-2 ring-offset-1 ring-[#FA2320]' : ''}`}>
                    {done ? <Check className="w-4 h-4" aria-hidden="true" /> : label}
                  </span>
                </HoverCard>
              </li>
            );
          })}
        </ol>
      )}
      <div className="mt-3 w-full bg-gray-100 rounded-full h-2">
        <div className="h-2 rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: goal.achieved ? '#22C55E' : '#081774' }} />
      </div>
      <p className="text-xs text-[#6B7280] mt-2">
        {goal.weeksAchieved > 0 ? `Você já bateu a meta em ${goal.weeksAchieved} ${goal.weeksAchieved === 1 ? 'semana' : 'semanas'}.` : 'Bata a meta para ganhar a conquista "Meta batida".'}
      </p>
    </section>
  );
}

/** Lista das últimas conquistas desbloqueadas. */
export function UnlockedList({ items, limit }: { items: UnlockedAchievementDTO[]; limit?: number }) {
  const list = limit ? items.slice(0, limit) : items;
  if (list.length === 0) {
    return <p className="text-sm text-[#9CA3AF]">Nenhuma conquista ainda. Estude hoje para desbloquear a primeira!</p>;
  }
  return (
    <ul className="divide-y divide-gray-100">
      {list.map((a) => (
        <li key={a.id} className="py-2.5 flex items-center gap-3">
          <AchievementMedal icon={a.icon} level={a.level} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-[#111827] truncate">{a.title} · {a.tier}</div>
            <div className="text-xs text-[#6B7280]">{unitLabel(a.target, a.unit)}</div>
          </div>
          <time className="text-xs text-[#9CA3AF] whitespace-nowrap" dateTime={a.unlockedAt}>{formatDate(a.unlockedAt)}</time>
        </li>
      ))}
    </ul>
  );
}
