import { PLATFORM_INFO } from '@shared/platforms';
import type { Platform } from '@shared/types';
import { cx } from '../lib/cx';
import { tr } from '../lib/i18n';

/** Neutral platform mark: brand colour + short monogram (no trademarked logos). */
const MONO: Record<Platform, string> = { instagram: 'IG', tiktok: 'TT', x: 'X', linkedin: 'in', facebook: 'f' };

export function PlatformMark({ platform, size = 'md', className }: { platform: Platform; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      aria-label={tr(PLATFORM_INFO[platform].label)}
      title={tr(PLATFORM_INFO[platform].label)}
      className={cx(
        'inline-grid shrink-0 place-items-center rounded-md font-bold text-white',
        size === 'sm' ? 'size-5 text-[9px]' : 'size-7 text-[11px]',
        className,
      )}
      style={{ background: PLATFORM_INFO[platform].color }}
    >
      {MONO[platform]}
    </span>
  );
}
