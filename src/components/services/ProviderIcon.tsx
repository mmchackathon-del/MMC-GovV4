import { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Compass,
  GraduationCap,
  HeartPulse,
  Landmark,
  Leaf,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { ServiceProviderIconKey } from '../../types/civic';
import { sanitizeExternalUrl } from '../../utils/civicLogic';

interface ProviderIconProps {
  iconKey: ServiceProviderIconKey;
  logoUrl?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ICON_MAP: Record<ServiceProviderIconKey, typeof Landmark> = {
  landmark: Landmark,
  shield: ShieldCheck,
  building: Building2,
  compass: Compass,
  heart: HeartPulse,
  leaf: Leaf,
  graduation: GraduationCap,
  wrench: Wrench,
  briefcase: Briefcase,
  alert: AlertTriangle,
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'w-9 h-9 rounded-lg', icon: 'w-4 h-4' },
  md: { box: 'w-11 h-11 rounded-lg', icon: 'w-5 h-5' },
  lg: { box: 'w-14 h-14 rounded-xl', icon: 'w-7 h-7' },
};

export function ProviderIcon({
  iconKey,
  logoUrl,
  alt = '',
  size = 'md',
}: ProviderIconProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeLogo = logoUrl ? sanitizeExternalUrl(logoUrl) : null;
  const Icon = ICON_MAP[iconKey] ?? Landmark;
  const dims = SIZE_CLASSES[size];

  if (safeLogo && !imgFailed) {
    return (
      <span
        className={`${dims.box} bg-white border border-[#DCE2EA] flex items-center justify-center overflow-hidden shrink-0`}
      >
        <img
          src={safeLogo}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-1"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dims.box} bg-[#F1F5F9] text-[#0F1E33] border border-[#DCE2EA] flex items-center justify-center shrink-0`}
    >
      <Icon className={dims.icon} />
    </span>
  );
}
