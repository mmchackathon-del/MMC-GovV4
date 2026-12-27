import type { CivicIssue, CivicUpdate, Language, PageRoute, QuickActionId } from '../types/civic';
import type { Translations } from '../i18n/translations';
import { HeroSection } from '../components/HeroSection';
import { QuickActionsSection } from '../components/QuickActionsSection';
import { CivicIssuesDashboard } from '../components/CivicIssuesDashboard';

interface HomePageProps {
  lang: Language;
  t: Translations;
  issues: CivicIssue[];
  updates: CivicUpdate[];
  selectedWard: number | 'all';
  onOpenReport: (prefillTitle?: string) => void;
  onOpenTrack: (id?: string) => void;
  onOpenServiceDrawer: (id: QuickActionId) => void;
  onViewUpdateDetails: (update: CivicUpdate) => void;
  onOpenComplaint: (trackingId: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function HomePage({
  lang,
  t,
  issues,
  updates,
  selectedWard,
  onOpenReport,
  onOpenTrack,
  onOpenServiceDrawer,
  onViewUpdateDetails,
  onOpenComplaint,
  onNavigate,
}: HomePageProps) {
  return (
    <>
      <HeroSection
        lang={lang}
        t={t}
        issues={issues}
        onOpenReport={onOpenReport}
        onOpenTrack={onOpenTrack}
        onOpenService={onOpenServiceDrawer}
        onSelectIssueOnMap={(issue) => onOpenTrack(issue.id)}
      />

      <QuickActionsSection
        lang={lang}
        t={t.quickActions}
        onActionSelect={onOpenServiceDrawer}
      />

      <CivicIssuesDashboard
        lang={lang}
        t={t}
        issues={issues}
        updates={updates}
        selectedWard={selectedWard}
        onOpenReport={onOpenReport}
        onOpenTrack={onOpenTrack}
        onViewUpdateDetails={onViewUpdateDetails}
        onOpenComplaint={onOpenComplaint}
        onNavigate={onNavigate}
      />
    </>
  );
}
