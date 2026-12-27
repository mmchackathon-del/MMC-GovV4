import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Bus,
  Droplets,
  PhoneCall,
  Trash2,
} from 'lucide-react';
import { DEMO_QUICK_ACTIONS } from '../data/demoData';
import type { Language, QuickActionId } from '../types/civic';
import type { Translations } from '../i18n/translations';

interface QuickActionsSectionProps {
  lang: Language;
  t: Translations['quickActions'];
  onActionSelect: (id: QuickActionId) => void;
}

const ACTION_ICONS: Record<QuickActionId, typeof AlertTriangle> = {
  siddhababa: AlertTriangle,
  waste_drainage: Trash2,
  streetlights_water: Droplets,
  ward_services: Building2,
  health_emergency: PhoneCall,
  transit: Bus,
};

export function QuickActionsSection({ lang, t, onActionSelect }: QuickActionsSectionProps) {
  return (
    <section
      id="quick-actions"
      aria-labelledby="quick-actions-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10"
    >
      <div className="mb-4 sm:mb-5">
        <h2
          id="quick-actions-heading"
          className="text-xl sm:text-2xl font-bold text-[#0F1E33] tracking-tight"
        >
          {t.sectionTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DEMO_QUICK_ACTIONS.map((action) => {
          const Icon = ACTION_ICONS[action.id];
          const isEmergency = action.id === 'health_emergency';

          return (
            <button
              key={action.id}
              type="button"
              onClick={() => onActionSelect(action.id)}
              className="group text-left bg-white hover:bg-[#F8FAFC] border border-[#DCE2EA] hover:border-[#0F1E33]/35 rounded-xl p-4 min-h-[84px] flex items-start gap-3.5 transition-colors cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                  isEmergency
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                    : 'bg-[#F1F5F9] text-[#0F1E33] border-[#E2E8F0]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#0F1E33] leading-snug">
                    {action.title[lang]}
                  </h3>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#64748B] group-hover:text-[#0F1E33] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-0.5 text-xs text-[#526071] leading-relaxed line-clamp-2">
                  {action.summary[lang]}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
