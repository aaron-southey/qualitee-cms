/** Icons editors can choose in Keystatic. Keep in sync with components/ui/Icon.astro. */
export const ICON_NAMES = [
  'bot',
  'brain-circuit',
  'clipboard-check',
  'git-branch',
  'gauge',
  'eye',
  'user-check',
  'graduation-cap',
  'shield-check',
  'workflow',
  'search-check',
  'sparkles',
  'code',
  'plug',
  'layers',
  'monitor-check',
  'route',
  'chart-line',
] as const;

export type IconName = (typeof ICON_NAMES)[number];
