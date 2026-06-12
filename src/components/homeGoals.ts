export interface HomeGoal {
  id: string;
  label: string;
  description: string;
  meta: string;
  templateId?: string;
  canvas?: { width: number; height: number };
}

export const HOME_GOALS: HomeGoal[] = [
  {
    id: 'logo-reveal',
    label: 'Logo reveal',
    description: 'Animate a mark into a polished opener with your uploaded brand asset.',
    meta: 'Dot Assembly template',
    templateId: 'lg-dot-assembly',
  },
  {
    id: 'title-card',
    label: 'Title card',
    description: 'Open a video, deck, or product update with editable kinetic type.',
    meta: 'Kicker Headline template',
    templateId: 'tc-kicker-headline',
  },
  {
    id: 'ui-callout',
    label: 'Product UI callout',
    description: 'Spotlight an interface moment with glass, focus, and motion accents.',
    meta: 'Hotkey template',
    templateId: 'gl-hotkey',
  },
  {
    id: 'social-loop',
    label: 'Social loop',
    description: 'Start a vertical motion canvas for reels, shorts, and launch posts.',
    meta: '1080 x 1920 blank',
    canvas: { width: 1080, height: 1920 },
  },
];
