import type { DeckSlideBoundary, Entity, Scene } from './types';

export interface DeckContinuityIssue {
  code:
    | 'deck-missing'
    | 'duplicate-slide-id'
    | 'non-positive-duration'
    | 'non-contiguous-start'
    | 'duration-mismatch'
    | 'keyframe-out-of-bounds'
    | 'sound-out-of-bounds';
  message: string;
  slideId?: string;
  entityId?: string;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function walkEntities(entities: Entity[], visit: (entity: Entity, path: string) => void, parentPath = '') {
  for (const entity of entities) {
    const path = parentPath ? `${parentPath}:${entity.id}` : entity.id;
    visit(entity, path);
    if (entity.children?.length) walkEntities(entity.children, visit, path);
  }
}

export function validatePitchDeckContinuity(scene: Pick<Scene, 'deck' | 'duration' | 'entities'>): DeckContinuityIssue[] {
  const slides: DeckSlideBoundary[] = scene.deck?.kind === 'pitch' && Array.isArray(scene.deck.slides) ? scene.deck.slides : [];
  if (!slides.length) {
    return [{ code: 'deck-missing', message: 'Scene does not contain pitch deck slide metadata.' }];
  }

  const issues: DeckContinuityIssue[] = [];
  const seen = new Set<string>();
  let expectedStart = 0;
  const epsilon = 0.005;

  slides.forEach((slide, index) => {
    if (seen.has(slide.id)) {
      issues.push({ code: 'duplicate-slide-id', slideId: slide.id, message: `Slide id "${slide.id}" is duplicated.` });
    }
    seen.add(slide.id);
    if (slide.duration <= 0) {
      issues.push({ code: 'non-positive-duration', slideId: slide.id, message: `Slide "${slide.label}" has a non-positive duration.` });
    }
    if (Math.abs(slide.start - expectedStart) > epsilon) {
      issues.push({
        code: 'non-contiguous-start',
        slideId: slide.id,
        message: `Slide "${slide.label}" starts at ${slide.start}s, expected ${round3(expectedStart)}s.`,
      });
    }
    expectedStart = round3(slide.start + Math.max(0, slide.duration));
    if (index === slides.length - 1 && Math.abs(expectedStart - scene.duration) > epsilon) {
      issues.push({
        code: 'duration-mismatch',
        slideId: slide.id,
        message: `Last slide ends at ${expectedStart}s, but the scene duration is ${scene.duration}s.`,
      });
    }
  });

  walkEntities(scene.entities, (entity, path) => {
    for (const track of entity.animations ?? []) {
      for (const keyframe of track.keyframes) {
        if (keyframe.t < -epsilon || keyframe.t > scene.duration + epsilon) {
          issues.push({
            code: 'keyframe-out-of-bounds',
            entityId: path,
            message: `Entity "${path}" has a ${track.property} keyframe outside the scene duration.`,
          });
          break;
        }
      }
    }
    for (const cue of entity.sounds ?? []) {
      const t = cue.t ?? 0;
      if (t < -epsilon || t > scene.duration + epsilon) {
        issues.push({
          code: 'sound-out-of-bounds',
          entityId: path,
          message: `Entity "${path}" has a sound cue outside the scene duration.`,
        });
        break;
      }
    }
  });

  return issues;
}
