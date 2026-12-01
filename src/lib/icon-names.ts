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
] as const;

export type IconName = (typeof ICON_NAMES)[number];
