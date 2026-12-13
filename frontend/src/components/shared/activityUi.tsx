import type { ActivityType } from '../../services/activityService';
import { TYPE_STYLE } from './activityStyles';

export function TypeBadge({ type, label }: { type: ActivityType; label: string }) {
  const style = TYPE_STYLE[type];
  const Icon = style.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold"
          style={{ background: style.bg, color: style.color }}>
      <Icon className="w-3.5 h-3.5" /> {label}
    </span>
  );
}
