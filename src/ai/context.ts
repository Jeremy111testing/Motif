import type { Scene } from '../engine/types';
import type { BrandKitProfile } from '../brandKit';
import { activeDeckSlideAt, resolveActorLanes } from '../deck';
import { sceneHasLogoSlot } from '../logo';
import type { Template } from '../templates';
import { getTemplateIntent } from '../templates/intent';
import { workspaceContextForScene, type AssistContext } from './prompts';
import type { AIProviderStatus } from './provider';

export type AssistMode = 'edit' | 'new';

export interface AssistContextInput {
  mode: AssistMode;
  scene: Scene;
  sourceTemplate?: Template | null;
  primarySelection: string | null;
  selectedIds: string[];
  selectedKeyframes: AssistContext['selectedKeyframes'];
  selectedCue: AssistContext['selectedCue'];
  playhead: number;
  loop: boolean;
  loopMode: AssistContext['loopMode'];
  brandKit?: BrandKitProfile | null;
}

export interface AssistContextChip {
  label: string;
  value: string;
  tone?: 'ok' | 'warn';
}

export interface AssistTrustCapsule {
  status: string;
  detail: string;
  chips: AssistContextChip[];
  actions: string[];
}

export interface AssistSelectionResolution {
  survivingIds: string[];
  storeSelectedIds: string[];
  primaryId: string | null;
  receipt: string;
}

function selectedScope(primarySelection: string | null, selectedIds: string[]): string[] {
  if (selectedIds.length) return selectedIds;
  return primarySelection ? [primarySelection] : [];
}

function deckContextForScene(scene: Scene, playhead: number): AssistContext['deck'] | undefined {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  if (!slides.length) return undefined;
  const activeSlide = activeDeckSlideAt(scene, playhead);
  return {
    kind: 'pitch',
    activeSlideId: activeSlide?.id ?? null,
    activeSlide: activeSlide ? { ...activeSlide } : undefined,
    slides: slides.map((slide) => ({ ...slide })),
  };
}

function actorLaneContextForScene(
  scene: Scene,
  selectedIds: string[],
  playhead: number
): AssistContext['actorLanes'] | undefined {
  const lanes = resolveActorLanes(scene);
  if (!lanes.length) return undefined;
  const selected = new Set(selectedIds);
  return lanes.map((lane) => ({
    actorId: lane.actorId,
    label: lane.label,
    clips: lane.clips.map((clip) => ({
      id: clip.id,
      name: clip.name,
      slideId: clip.slideId,
      slideLabel: clip.slideLabel,
      start: clip.start,
      end: clip.end,
      selected: selected.has(clip.id),
      active: playhead >= clip.start - 0.001 && playhead < clip.end - 0.001,
    })),
  }));
}

export function resolveAssistEditSelection(options: {
  beforeSelected: string[];
  primarySelection: string | null;
  entityLabel: (id: string) => string | null;
}): AssistSelectionResolution {
  const labels = new Map<string, string>();
  const survivingIds = options.beforeSelected.filter((id) => {
    const label = options.entityLabel(id);
    if (!label) return false;
    labels.set(id, label);
    return true;
  });
  const primaryId =
    options.primarySelection && labels.has(options.primarySelection)
      ? options.primarySelection
      : survivingIds[survivingIds.length - 1] ?? null;
  const primaryLabel = primaryId ? labels.get(primaryId) : null;
  const storeSelectedIds =
    primaryId && survivingIds.length > 1 ? [...survivingIds.filter((id) => id !== primaryId), primaryId] : survivingIds;

  return {
    survivingIds,
    storeSelectedIds,
    primaryId,
    receipt: primaryLabel
      ? `Updated selected layer: ${primaryLabel}`
      : options.beforeSelected.length
        ? 'Scene updated; previous selection was removed.'
        : 'Scene updated.',
  };
}

export function buildAssistContext(input: AssistContextInput): AssistContext {
  const sourceTemplate =
    input.mode === 'edit' && input.sourceTemplate
      ? (() => {
          const intent = getTemplateIntent(input.sourceTemplate);
          return {
            id: input.sourceTemplate.id,
            label: input.sourceTemplate.label,
            category: input.sourceTemplate.category,
            vibe: input.sourceTemplate.vibe,
            tagline: input.sourceTemplate.tagline,
            intent: intent.id,
            bestFor: intent.bestFor,
            editFocus: intent.editFocus,
            recommendedExportPresetId: intent.recommendedExportPresetId,
            hasLogoSlot: sceneHasLogoSlot(input.sourceTemplate.scene),
          };
        })()
      : null;
  const editSelection = input.mode === 'edit' ? selectedScope(input.primarySelection, input.selectedIds) : [];

  return {
    workspace: workspaceContextForScene(input.scene, input.loop, input.loopMode),
    sourceTemplate,
    primarySelection: input.mode === 'edit' ? input.primarySelection : null,
    selectedIds: editSelection,
    selectedKeyframes: input.mode === 'edit' ? input.selectedKeyframes : [],
    selectedCue: input.mode === 'edit' ? input.selectedCue : null,
    playhead: Math.round(input.playhead * 1000) / 1000,
    deck: input.mode === 'edit' ? deckContextForScene(input.scene, input.playhead) : undefined,
    actorLanes: input.mode === 'edit' ? actorLaneContextForScene(input.scene, editSelection, input.playhead) : undefined,
    loop: input.loop,
    loopMode: input.loopMode,
    sceneDefaults: {
      palette: input.scene.palette,
      defaultEase: input.scene.defaultEase,
      audio: input.scene.audio,
      brandKit: input.brandKit
        ? {
            name: input.brandKit.name,
            palette: input.brandKit.palette,
            headingFont: input.brandKit.headingFont,
            bodyFont: input.brandKit.bodyFont,
            hasLogo: Boolean(input.brandKit.logo),
          }
        : undefined,
    },
  };
}

export function buildAssistTrustCapsule(options: {
  context: AssistContext;
  mode: AssistMode;
  providerStatus: AIProviderStatus;
  modelLabel: string;
}): AssistTrustCapsule {
  const { context, mode, providerStatus, modelLabel } = options;
  const workspace = context.workspace;
  const selectedCount = context.selectedIds.length;
  const paletteCount = context.sceneDefaults.palette?.length ?? 0;
  const brandKit = context.sceneDefaults.brandKit;
  const audio = context.sceneDefaults.audio as { theme?: string; auto?: boolean } | undefined;
  const chips: AssistContextChip[] = [
    { label: 'Mode', value: mode === 'edit' ? 'Edit scene' : 'New scene' },
    { label: 'AI', value: `${providerStatus.label} / ${modelLabel}`, tone: providerStatus.tone },
    { label: 'Canvas', value: `${workspace?.width ?? 0}x${workspace?.height ?? 0} ${workspace?.aspectPreset ?? 'custom'}` },
    { label: 'Selection', value: selectedCount ? `${selectedCount} layer${selectedCount === 1 ? '' : 's'}` : 'Whole scene' },
    { label: 'Playhead', value: `${context.playhead.toFixed(2)}s` },
    { label: 'Brand', value: brandKit ? `${brandKit.name}${brandKit.hasLogo ? ' + logo' : ''}` : 'No kit' },
    { label: 'Palette', value: paletteCount ? `${paletteCount} colors` : 'Scene colors' },
    { label: 'Ease', value: context.sceneDefaults.defaultEase ?? 'Scene default' },
    { label: 'Sound', value: audio?.theme ? `${audio.theme}${audio.auto === false ? ' manual' : ''}` : 'Scene default' },
  ];

  if (context.sourceTemplate) {
    chips.splice(3, 0, { label: 'Template', value: context.sourceTemplate.label });
    chips.splice(4, 0, { label: 'Intent', value: context.sourceTemplate.intent });
    chips.push({ label: 'Export', value: context.sourceTemplate.recommendedExportPresetId });
  }

  if (context.deck) {
    chips.push({ label: 'Deck', value: `${context.deck.slides.length} slide${context.deck.slides.length === 1 ? '' : 's'}` });
    if (context.deck.activeSlide) {
      chips.push({ label: 'Slide', value: context.deck.activeSlide.label });
    }
  }

  if (context.actorLanes?.length) {
    const clipCount = context.actorLanes.reduce((sum, lane) => sum + lane.clips.length, 0);
    chips.push({
      label: 'Actors',
      value: `${context.actorLanes.length} lane${context.actorLanes.length === 1 ? '' : 's'} / ${clipCount} clips`,
    });
  }

  const actions = [
    ...(context.deck?.activeSlide ? [`Critique ${context.deck.activeSlide.label} slide`, 'Tune deck rhythm'] : []),
    ...(context.actorLanes?.length ? ['Review actor continuity'] : []),
    ...(context.sourceTemplate?.editFocus ?? []),
    ...(brandKit ? ['Apply brand kit'] : paletteCount ? ['Use brand palette'] : []),
    selectedCount ? 'Edit selected layer' : 'Tune whole scene',
  ].slice(0, 5);

  return {
    status:
      providerStatus.mode === 'playback'
        ? 'Playback demo: no network'
        : providerStatus.ready
          ? providerStatus.verified
            ? 'Assistant gateway verified'
            : 'Assistant gateway configured'
          : 'Assistant gateway needs setup',
    detail: providerStatus.detail,
    chips,
    actions,
  };
}
