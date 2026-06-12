import type { Entity } from '../engine/types';
import type { Template } from './index';

export type TemplateIntentId =
  | 'logo-reveal'
  | 'title-card'
  | 'product-ui'
  | 'launch'
  | 'explainer'
  | 'ambient-loop';

export interface TemplateIntentDefinition {
  id: TemplateIntentId;
  label: string;
  description: string;
}

export interface TemplateIntent {
  id: TemplateIntentId;
  bestFor: string;
  useCases: string[];
  editFocus: string[];
  recommendedExportPresetId: string;
  exportHint: string;
}

export const TEMPLATE_INTENTS: TemplateIntentDefinition[] = [
  {
    id: 'logo-reveal',
    label: 'Logo reveal',
    description: 'Openers and stings that resolve into a brand mark.',
  },
  {
    id: 'title-card',
    label: 'Title card',
    description: 'Kinetic type for updates, decks, chapters, and captions.',
  },
  {
    id: 'product-ui',
    label: 'Product UI',
    description: 'Glass panels, controls, callouts, and product surfaces.',
  },
  {
    id: 'launch',
    label: 'Launch',
    description: 'High-signal intros, announcements, and product moments.',
  },
  {
    id: 'explainer',
    label: 'Explainer',
    description: 'Systems, diagrams, terminal flows, and architecture motion.',
  },
  {
    id: 'ambient-loop',
    label: 'Ambient loop',
    description: 'Living backgrounds, presence states, and mood loops.',
  },
];

const CATEGORY_INTENTS: Record<string, TemplateIntentId> = {
  'Logo reveals': 'logo-reveal',
  'Title cards': 'title-card',
  Glass: 'product-ui',
  Blueprint: 'explainer',
  Presence: 'ambient-loop',
  Aurora: 'ambient-loop',
  Geometry: 'launch',
  'Point systems': 'launch',
  'Tech minimal': 'launch',
  'Warm editorial': 'title-card',
};

const ID_INTENTS: Record<string, TemplateIntentId> = {
  glasswork: 'product-ui',
  blueprint: 'explainer',
  presence: 'ambient-loop',
  aurora: 'ambient-loop',
  pointfield: 'launch',
  blossom: 'launch',
  constellation: 'explainer',
  currents: 'ambient-loop',
  signal: 'launch',
  outro: 'title-card',
};

function hasLogoSlot(entities: Entity[]): boolean {
  return entities.some((entity) => entity.logoSlot || (entity.children ? hasLogoSlot(entity.children) : false));
}

function primaryIntent(template: Pick<Template, 'id' | 'category' | 'scene'>): TemplateIntentId {
  if (ID_INTENTS[template.id]) return ID_INTENTS[template.id];
  if (hasLogoSlot(template.scene.entities)) return 'logo-reveal';
  return CATEGORY_INTENTS[template.category] ?? 'launch';
}

function bestFor(template: Pick<Template, 'label' | 'category'>, intent: TemplateIntentId): string {
  switch (intent) {
    case 'logo-reveal':
      return 'Brand openers, product intros, and app splash motion';
    case 'title-card':
      return 'Launch updates, deck sections, explainers, and social titles';
    case 'product-ui':
      return 'Feature callouts, UI demos, release notes, and product walkthroughs';
    case 'explainer':
      return 'Architecture, systems, workflows, terminal demos, and technical diagrams';
    case 'ambient-loop':
      return 'Website loops, waiting states, presence moments, and atmospheric backdrops';
    case 'launch':
      return template.category === 'Geometry'
        ? 'Abstract launch beats, bumpers, and motion identity systems'
        : 'Product announcements, technical intros, and cinematic hero moments';
  }
}

function editFocus(intent: TemplateIntentId): string[] {
  switch (intent) {
    case 'logo-reveal':
      return ['Upload logo', 'Edit caption', 'Tune reveal timing'];
    case 'title-card':
      return ['Edit headline', 'Adjust type timing', 'Swap palette'];
    case 'product-ui':
      return ['Edit UI copy', 'Replace panel colors', 'Tune shine sweep'];
    case 'explainer':
      return ['Rename labels', 'Move modules', 'Adjust draw-on timing'];
    case 'ambient-loop':
      return ['Tune palette', 'Adjust pulse speed', 'Export as loop'];
    case 'launch':
      return ['Edit hero word', 'Tune focal motion', 'Export platform preset'];
  }
}

function exportHint(intent: TemplateIntentId): string {
  switch (intent) {
    case 'logo-reveal':
    case 'launch':
      return 'HD Product Demo or Social Vertical';
    case 'title-card':
      return 'Native MP4 or Square Post';
    case 'product-ui':
      return 'HD Product Demo';
    case 'explainer':
      return 'HD Product Demo or PNG Sequence';
    case 'ambient-loop':
      return 'Web Loop or Transparent PNG Sequence';
  }
}

function recommendedExportPresetId(intent: TemplateIntentId): string {
  switch (intent) {
    case 'logo-reveal':
    case 'launch':
      return 'hd-product';
    case 'title-card':
      return 'square-post';
    case 'product-ui':
    case 'explainer':
      return 'hd-product';
    case 'ambient-loop':
      return 'web-loop';
  }
}

export function getTemplateIntent(template: Pick<Template, 'id' | 'label' | 'category' | 'scene'>): TemplateIntent {
  const id = primaryIntent(template);
  return {
    id,
    bestFor: bestFor(template, id),
    useCases: [TEMPLATE_INTENTS.find((intent) => intent.id === id)?.label ?? 'Launch'],
    editFocus: editFocus(id),
    recommendedExportPresetId: recommendedExportPresetId(id),
    exportHint: exportHint(id),
  };
}

export function templateMatchesIntent(
  template: Pick<Template, 'id' | 'label' | 'category' | 'scene'>,
  intentId: TemplateIntentId | 'all'
): boolean {
  return intentId === 'all' || getTemplateIntent(template).id === intentId;
}
