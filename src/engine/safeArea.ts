import type { Entity, Scene } from './types';

export type SafeAreaKind = 'title' | 'action';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type SceneSize = Pick<Scene, 'width' | 'height'>;
type TextLikeEntity = Partial<Entity>;

export const SAFE_AREA_INSETS: Record<SafeAreaKind, { x: number; y: number }> = {
  title: { x: 0.06, y: 0.08 },
  action: { x: 0.035, y: 0.05 },
};

const finite = (value: unknown): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const numberOr = (value: unknown, fallback: number): number => finite(value) ?? fallback;
const stringOr = (value: unknown, fallback: string): string => (typeof value === 'string' ? value : fallback);

function sizeOf(sizeOrWidth: SceneSize | number, height?: number): SceneSize {
  if (typeof sizeOrWidth === 'number') {
    return {
      width: numberOr(sizeOrWidth, 1920),
      height: numberOr(height, 1080),
    };
  }
  return {
    width: numberOr(sizeOrWidth.width, 1920),
    height: numberOr(sizeOrWidth.height, 1080),
  };
}

export function safeAreaRect(size: SceneSize, kind: SafeAreaKind = 'title'): Rect {
  const inset = SAFE_AREA_INSETS[kind];
  return {
    x: size.width * inset.x,
    y: size.height * inset.y,
    w: size.width * (1 - inset.x * 2),
    h: size.height * (1 - inset.y * 2),
  };
}

export function safeAreaRects(size: SceneSize): Record<SafeAreaKind, Rect>;
export function safeAreaRects(width: number, height: number): Record<SafeAreaKind, Rect>;
export function safeAreaRects(sizeOrWidth: SceneSize | number, height?: number): Record<SafeAreaKind, Rect> {
  const size = sizeOf(sizeOrWidth, height);
  return {
    title: safeAreaRect(size, 'title'),
    action: safeAreaRect(size, 'action'),
  };
}

export function rectInsideSafeArea(rect: Rect, size: SceneSize, kind: SafeAreaKind = 'title'): boolean {
  const safe = safeAreaRect(size, kind);
  const epsilon = 1e-6;
  return (
    rect.x + epsilon >= safe.x &&
    rect.y + epsilon >= safe.y &&
    rect.x + rect.w <= safe.x + safe.w + epsilon &&
    rect.y + rect.h <= safe.y + safe.h + epsilon
  );
}

export function shiftRectIntoSafeArea(rect: Rect, size: SceneSize, kind: SafeAreaKind = 'title'): { dx: number; dy: number } {
  const safe = safeAreaRect(size, kind);
  let dx = 0;
  let dy = 0;

  if (rect.w > safe.w) {
    dx = safe.x + safe.w / 2 - (rect.x + rect.w / 2);
  } else if (rect.x < safe.x) {
    dx = safe.x - rect.x;
  } else if (rect.x + rect.w > safe.x + safe.w) {
    dx = safe.x + safe.w - (rect.x + rect.w);
  }

  if (rect.h > safe.h) {
    dy = safe.y + safe.h / 2 - (rect.y + rect.h / 2);
  } else if (rect.y < safe.y) {
    dy = safe.y - rect.y;
  } else if (rect.y + rect.h > safe.y + safe.h) {
    dy = safe.y + safe.h - (rect.y + rect.h);
  }

  return { dx, dy };
}

export function textEntityRect(entity: TextLikeEntity, absoluteX = numberOr(entity.x, 0), absoluteY = numberOr(entity.y, 0)): Rect | null {
  const type = stringOr(entity.type, '');
  if (type !== 'text' && type !== 'dottext') return null;

  const scale = Math.abs(numberOr(entity.scale, 1));
  const fontSize = numberOr(entity.fontSize, type === 'dottext' ? 160 : 72);
  const text = stringOr(entity.text, type === 'dottext' ? 'MOTIF' : 'Text');
  const letterSpacing = numberOr(entity.letterSpacing, 0);
  const w = Math.max(20, text.length * fontSize * 0.58 + Math.max(0, text.length - 1) * letterSpacing);
  const h = fontSize * (type === 'dottext' ? 1.2 : 1.25);
  const align = stringOr(entity.align, 'center');
  const ox = align === 'left' ? w / 2 : align === 'right' ? -w / 2 : 0;
  const boxW = w * scale;
  const boxH = h * scale;

  return {
    x: absoluteX + ox * scale - boxW / 2,
    y: absoluteY - boxH / 2,
    w: boxW,
    h: boxH,
  };
}
