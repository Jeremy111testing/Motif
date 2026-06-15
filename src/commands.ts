export type CommandId =
  | 'go-home'
  | 'new-wide'
  | 'new-square'
  | 'new-vertical'
  | 'new-banner'
  | 'add-text'
  | 'add-logo-image'
  | 'open-templates'
  | 'open-slides'
  | 'show-pitch-guide'
  | 'open-elements'
  | 'open-logo'
  | 'open-layers'
  | 'toggle-safe-area'
  | 'open-doctor'
  | 'open-assist'
  | 'open-settings'
  | 'open-export'
  | 'save-project'
  | 'play-pause'
  | 'undo'
  | 'redo';

export type CommandGroup = 'Create' | 'Navigate' | 'Workspace' | 'Edit' | 'Playback' | 'Output';

export interface CommandSpec {
  id: CommandId;
  title: string;
  detail: string;
  group: CommandGroup;
  keywords: string[];
  shortcut?: string;
  disabled?: boolean;
}

export const COMMANDS: CommandSpec[] = [
  {
    id: 'new-wide',
    title: 'New 16:9 Canvas',
    detail: 'Start a 1920 x 1080 product motion scene',
    group: 'Create',
    keywords: ['blank', 'landscape', 'video', 'hd', 'demo'],
  },
  {
    id: 'new-vertical',
    title: 'New Vertical Canvas',
    detail: 'Start a 1080 x 1920 story or reel scene',
    group: 'Create',
    keywords: ['blank', 'portrait', 'story', 'reel', 'tiktok'],
  },
  {
    id: 'add-text',
    title: 'Add Text',
    detail: 'Place an editable headline at the center',
    group: 'Create',
    keywords: ['headline', 'title', 'copy', 'type'],
  },
  {
    id: 'add-logo-image',
    title: 'Add Logo/Image',
    detail: 'Place a brand-aware image slot',
    group: 'Create',
    keywords: ['logo', 'brand', 'asset', 'upload', 'picture', 'media'],
  },
  {
    id: 'open-assist',
    title: 'Assist',
    detail: 'Ask for an AI edit on the current scene',
    group: 'Workspace',
    keywords: ['ai', 'prompt', 'generate', 'refine', 'rewrite'],
  },
  {
    id: 'open-export',
    title: 'Export',
    detail: 'Open platform presets and render formats',
    group: 'Output',
    keywords: ['download', 'mp4', 'webm', 'png', 'preset', 'platform', 'render'],
  },
  {
    id: 'open-layers',
    title: 'Layers',
    detail: 'Select, reorder, group, and manage objects',
    group: 'Workspace',
    keywords: ['objects', 'selection', 'arrange', 'stack'],
  },
  {
    id: 'toggle-safe-area',
    title: 'Safe Area Overlay',
    detail: 'Show title and action safe bounds on the stage',
    group: 'Workspace',
    keywords: ['safe area', 'title safe', 'action safe', 'overlay', 'bounds', 'guide'],
  },
  {
    id: 'open-doctor',
    title: 'Scene Doctor',
    detail: 'Review scene diagnostics and jump to issues',
    group: 'Workspace',
    keywords: ['doctor', 'qa', 'lint', 'diagnostics', 'safe area', 'contrast', 'collision', 'leak'],
  },
  {
    id: 'open-templates',
    title: 'Templates',
    detail: 'Browse editable product motion starters',
    group: 'Workspace',
    keywords: ['gallery', 'starter', 'chain', 'remix'],
  },
  {
    id: 'open-slides',
    title: 'Slides',
    detail: 'Assemble an animated pitch deck timeline',
    group: 'Workspace',
    keywords: ['deck', 'pitch', 'presentation', 'slides', 'investor', 'story'],
  },
  {
    id: 'show-pitch-guide',
    title: 'First Run Guide',
    detail: 'Resume the guided pitch deck path',
    group: 'Workspace',
    keywords: ['guide', 'guided', 'onboarding', 'first run', 'deck', 'pitch', 'finish'],
  },
  {
    id: 'open-elements',
    title: 'Elements',
    detail: 'Add text, shapes, media, and logo objects',
    group: 'Workspace',
    keywords: ['add', 'shape', 'text', 'image', 'media'],
  },
  {
    id: 'open-logo',
    title: 'Brand Kit',
    detail: 'Save and apply logo, palette, and type',
    group: 'Workspace',
    keywords: ['brand', 'kit', 'logo', 'palette', 'type', 'font', 'asset', 'upload', 'mark'],
  },
  {
    id: 'save-project',
    title: 'Save Project',
    detail: 'Save this scene on this device',
    group: 'Output',
    keywords: ['local', 'project', 'persist'],
    shortcut: 'Ctrl+S',
  },
  {
    id: 'open-settings',
    title: 'Settings',
    detail: 'Manage assistant configuration',
    group: 'Navigate',
    keywords: ['api', 'key', 'anthropic', 'claude'],
  },
  {
    id: 'go-home',
    title: 'Home',
    detail: 'Return to goal-based starters',
    group: 'Navigate',
    keywords: ['start', 'goals', 'templates'],
  },
  {
    id: 'new-square',
    title: 'New Square Canvas',
    detail: 'Start a 1080 x 1080 social post scene',
    group: 'Create',
    keywords: ['blank', 'social', 'post', 'instagram'],
  },
  {
    id: 'new-banner',
    title: 'New Banner Canvas',
    detail: 'Start a 1600 x 900 launch banner scene',
    group: 'Create',
    keywords: ['blank', 'launch', 'hero', 'website'],
  },
  {
    id: 'play-pause',
    title: 'Play or Pause',
    detail: 'Toggle timeline playback',
    group: 'Playback',
    keywords: ['preview', 'transport', 'timeline'],
    shortcut: 'Space',
  },
  {
    id: 'undo',
    title: 'Undo',
    detail: 'Step back one edit',
    group: 'Edit',
    keywords: ['history', 'revert'],
    shortcut: 'Ctrl+Z',
  },
  {
    id: 'redo',
    title: 'Redo',
    detail: 'Restore the next edit',
    group: 'Edit',
    keywords: ['history', 'again'],
    shortcut: 'Ctrl+Shift+Z',
  },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function scoreField(field: string, token: string, startsWeight: number, includesWeight: number): number {
  if (!field) return 0;
  if (field.split(' ').some((word) => word.startsWith(token))) return startsWeight;
  if (token.length <= 2) return 0;
  if (field.includes(token)) return includesWeight;
  return 0;
}

function scoreCommand(command: CommandSpec, tokens: string[]): number {
  const title = normalize(command.title);
  const detail = normalize(command.detail);
  const group = normalize(command.group);
  const shortcut = normalize(command.shortcut ?? '');
  const keywords = command.keywords.map(normalize);

  let total = 0;
  for (const token of tokens) {
    const keywordScore = Math.max(...keywords.map((keyword) => scoreField(keyword, token, 62, 46)), 0);
    const best = Math.max(
      scoreField(title, token, 90, 70),
      keywordScore,
      scoreField(group, token, 42, 32),
      scoreField(detail, token, 36, 24),
      scoreField(shortcut, token, 28, 20)
    );
    if (best === 0) return 0;
    total += best;
  }

  return total;
}

export function filterCommands(commands: CommandSpec[], query: string, limit = 9): CommandSpec[] {
  const clean = normalize(query);
  if (!clean) return commands.slice(0, limit);

  const tokens = clean.split(' ').filter(Boolean);
  return commands
    .map((command, index) => ({ command, index, score: scoreCommand(command, tokens) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((item) => item.command);
}
