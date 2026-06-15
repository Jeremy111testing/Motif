import type { Entity, Scene } from './engine/types';
import { applyLogoToScene } from './logo';

export type BrandFont = 'sans' | 'serif' | 'mono';

export interface BrandKitProfile {
  name: string;
  logo?: string;
  palette: string[];
  headingFont: BrandFont;
  bodyFont: BrandFont;
  updatedAt: number;
}

export const BRAND_KIT_KEY = 'motif.brandKit';
export const BRAND_KIT_PACK_SCHEMA = 'motif.brandKit.v1';
export const BRAND_KIT_RECEIPT_SCHEMA = 'motif.brandKitReceipt.v1';
export const BRAND_FONT_OPTIONS: BrandFont[] = ['sans', 'serif', 'mono'];

const HEX = /^#[0-9A-F]{6}$/;
const HEX_BODY = /^[0-9A-F]{6}$/;
const PACK_LOGO_DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_PACK_LOGO_LENGTH = 750_000;
const MAX_RECEIPT_CHANGES = 4;

export type BrandKitPackLogoStatus = 'included' | 'omitted' | 'none';
export type BrandKitReceiptStatus = 'clean' | 'repaired' | 'blocked';
export type BrandKitReceiptAction = 'export' | 'import' | 'apply';

export interface BrandKitPackLogo {
  kind: 'data-image';
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
  src: string;
}

export interface BrandKitPackProfile {
  name: string;
  palette: string[];
  headingFont: BrandFont;
  bodyFont: BrandFont;
  logo?: BrandKitPackLogo;
}

export interface BrandKitPack {
  schema: typeof BRAND_KIT_PACK_SCHEMA;
  exportedAt: number;
  profile: BrandKitPackProfile;
}

export interface BrandKitReceiptChange {
  kind: string;
  label: string;
  message: string;
}

export interface BrandKitReceipt {
  schema: typeof BRAND_KIT_RECEIPT_SCHEMA;
  action: BrandKitReceiptAction;
  status: BrandKitReceiptStatus;
  label: string;
  message: string;
  filename?: string;
  fileSize?: number;
  profile?: {
    name: string;
    colorCount: number;
    headingFont: BrandFont;
    bodyFont: BrandFont;
    logo: BrandKitPackLogoStatus;
  };
  changes: BrandKitReceiptChange[];
}

export interface BrandKitPackResult {
  filename: string;
  text: string;
  pack: BrandKitPack;
  profile: BrandKitProfile;
  receipt: BrandKitReceipt;
}

export interface BrandKitPackImportResult {
  profile: BrandKitProfile;
  receipt: BrandKitReceipt;
}

interface LogoSanitizeResult {
  logo?: BrandKitPackLogo;
  status: BrandKitPackLogoStatus;
  change?: BrandKitReceiptChange;
}

function storageOrNull(storage?: Storage): Storage | null {
  if (storage) return storage;
  try {
    return localStorage;
  } catch {
    return null;
  }
}

function sanitizeFont(value: unknown, fallback: BrandFont): BrandFont {
  return typeof value === 'string' && BRAND_FONT_OPTIONS.includes(value as BrandFont) ? (value as BrandFont) : fallback;
}

function receiptSummary(profile: BrandKitProfile, logo: BrandKitPackLogoStatus): BrandKitReceipt['profile'] {
  return {
    name: profile.name,
    colorCount: profile.palette.length,
    headingFont: profile.headingFont,
    bodyFont: profile.bodyFont,
    logo,
  };
}

function makeReceipt(
  action: BrandKitReceiptAction,
  status: BrandKitReceiptStatus,
  message: string,
  options: {
    filename?: string;
    fileSize?: number;
    profile?: BrandKitProfile;
    logo?: BrandKitPackLogoStatus;
    changes?: BrandKitReceiptChange[];
  } = {}
): BrandKitReceipt {
  const cleanLabel = action === 'export' ? 'Kit exported' : action === 'apply' ? 'Kit applied' : 'Kit imported';
  const repairedLabel = action === 'export' ? 'Kit exported with repairs' : action === 'apply' ? 'Kit applied' : 'Kit imported with repairs';
  const label = status === 'blocked' ? 'Kit blocked' : status === 'repaired' ? repairedLabel : cleanLabel;
  return {
    schema: BRAND_KIT_RECEIPT_SCHEMA,
    action,
    status,
    label,
    message,
    ...(options.filename ? { filename: options.filename } : {}),
    ...(typeof options.fileSize === 'number' ? { fileSize: options.fileSize } : {}),
    ...(options.profile ? { profile: receiptSummary(options.profile, options.logo ?? (options.profile.logo ? 'included' : 'none')) } : {}),
    changes: (options.changes ?? []).slice(0, MAX_RECEIPT_CHANGES),
  };
}

export function normalizeBrandHexColor(value: string): string | null {
  const color = value.trim().toUpperCase();
  if (HEX.test(color)) return color;
  return HEX_BODY.test(color) ? `#${color}` : null;
}

function normalizePalette(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const colors = value
    .filter((color): color is string => typeof color === 'string')
    .map(normalizeBrandHexColor)
    .filter((color): color is string => color !== null);
  return [...new Set(colors)].slice(0, 10);
}

export function sanitizeBrandPalette(value: unknown, fallback?: string[]): string[] {
  const colors = normalizePalette(value);
  return colors.length ? colors : normalizePalette(fallback);
}

export function sanitizeBrandKitProfile(value: unknown, fallback?: Partial<BrandKitProfile>): BrandKitProfile {
  const raw = typeof value === 'object' && value !== null ? (value as Partial<BrandKitProfile>) : {};
  const fallbackName = fallback?.name ?? 'My brand';
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : fallbackName;
  const logo = typeof raw.logo === 'string' && raw.logo.trim() ? raw.logo.trim() : fallback?.logo;
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now();
  return {
    name,
    ...(logo ? { logo } : {}),
    palette: sanitizeBrandPalette(raw.palette, fallback?.palette),
    headingFont: sanitizeFont(raw.headingFont, fallback?.headingFont ?? 'sans'),
    bodyFont: sanitizeFont(raw.bodyFont, fallback?.bodyFont ?? 'sans'),
    updatedAt,
  };
}

function slugBrandName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'brand-kit';
}

export function brandKitFilename(profile: Pick<BrandKitProfile, 'name'>): string {
  return `${slugBrandName(profile.name)}.motif-kit.json`;
}

function sanitizeBrandLogoForPack(value: unknown, changeKind = 'logo.omitted'): LogoSanitizeResult {
  if (typeof value !== 'string' || !value.trim()) return { status: 'none' };
  const src = value.trim();
  if (src.length > MAX_PACK_LOGO_LENGTH) {
    return {
      status: 'omitted',
      change: {
        kind: changeKind,
        label: 'Logo omitted',
        message: 'The logo was larger than the share-pack limit.',
      },
    };
  }
  if (!PACK_LOGO_DATA_URL.test(src)) {
    return {
      status: 'omitted',
      change: {
        kind: changeKind,
        label: 'Logo omitted',
        message: 'Only embedded PNG, JPEG, WebP, or GIF logos are portable in v1 kits.',
      },
    };
  }
  const mimeType = src.slice(5, src.indexOf(';')) as BrandKitPackLogo['mimeType'];
  return { status: 'included', logo: { kind: 'data-image', mimeType, src } };
}

function changesForProfileSanitization(raw: Record<string, unknown>, profile: BrandKitProfile): BrandKitReceiptChange[] {
  const changes: BrandKitReceiptChange[] = [];
  if (typeof raw.name !== 'string' || raw.name.trim().slice(0, 80) !== profile.name) {
    changes.push({ kind: 'name.normalized', label: 'Name normalized', message: `Using "${profile.name}".` });
  }
  const rawPalette = Array.isArray(raw.palette) ? raw.palette : [];
  const normalizedPalette = normalizePalette(rawPalette);
  if (normalizedPalette.length !== rawPalette.length || normalizedPalette.some((color, index) => color !== rawPalette[index])) {
    changes.push({
      kind: 'palette.normalized',
      label: 'Palette repaired',
      message: `Kept ${profile.palette.length} valid color${profile.palette.length === 1 ? '' : 's'}.`,
    });
  }
  if (raw.headingFont !== profile.headingFont) {
    changes.push({ kind: 'font.heading', label: 'Heading font repaired', message: `Heading font set to ${profile.headingFont}.` });
  }
  if (raw.bodyFont !== profile.bodyFont) {
    changes.push({ kind: 'font.body', label: 'Body font repaired', message: `Body font set to ${profile.bodyFont}.` });
  }
  return changes;
}

export function serializeBrandKitPack(profile: BrandKitProfile, options: { exportedAt?: number } = {}): BrandKitPackResult {
  const sanitized = sanitizeBrandKitProfile(profile);
  const changes: BrandKitReceiptChange[] = [];
  const logo = sanitizeBrandLogoForPack(sanitized.logo, 'logo.export-omitted');
  if (logo.change) changes.push(logo.change);
  const packProfile: BrandKitPackProfile = {
    name: sanitized.name,
    palette: sanitized.palette,
    headingFont: sanitized.headingFont,
    bodyFont: sanitized.bodyFont,
    ...(logo.logo ? { logo: logo.logo } : {}),
  };
  const pack: BrandKitPack = {
    schema: BRAND_KIT_PACK_SCHEMA,
    exportedAt: options.exportedAt ?? Date.now(),
    profile: packProfile,
  };
  const filename = brandKitFilename(sanitized);
  return {
    filename,
    text: `${JSON.stringify(pack, null, 2)}\n`,
    pack,
    profile: sanitized,
    receipt: makeReceipt(
      'export',
      changes.length ? 'repaired' : 'clean',
      `${sanitized.name} pack is ready with ${sanitized.palette.length} color${sanitized.palette.length === 1 ? '' : 's'}.`,
      { filename, profile: sanitized, logo: logo.status, changes }
    ),
  };
}

function rawPackProfile(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Brand kit profile is missing.');
  }
  const raw = value as Record<string, unknown>;
  const fonts = typeof raw.fonts === 'object' && raw.fonts !== null ? (raw.fonts as Record<string, unknown>) : {};
  return {
    name: raw.name,
    palette: raw.palette,
    headingFont: raw.headingFont ?? fonts.heading,
    bodyFont: raw.bodyFont ?? fonts.body,
  };
}

function rawPackLogo(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const profile = raw.profile;
  if (typeof profile !== 'object' || profile === null) return undefined;
  const logo = (profile as Record<string, unknown>).logo;
  if (typeof logo !== 'object' || logo === null) return logo;
  return (logo as Record<string, unknown>).src;
}

export function parseBrandKitPack(text: string, options: { filename?: string; fileSize?: number; importedAt?: number } = {}): BrandKitPackImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Could not read Brand Kit JSON.');
  }
  if (typeof raw !== 'object' || raw === null) throw new Error('Brand Kit JSON must be an object.');
  const pack = raw as Record<string, unknown>;
  if (pack.schema !== BRAND_KIT_PACK_SCHEMA) throw new Error('This is not a Motif Brand Kit pack. Use Open for scene files.');
  const rawProfile = rawPackProfile(pack.profile);
  const palette = sanitizeBrandPalette(rawProfile.palette);
  if (!palette.length) throw new Error('Brand Kit packs need at least one valid palette color.');
  const profile = sanitizeBrandKitProfile(
    {
      ...rawProfile,
      palette,
      updatedAt: options.importedAt ?? Date.now(),
    },
    { name: 'Imported brand', headingFont: 'sans', bodyFont: 'sans' }
  );
  const changes = changesForProfileSanitization(rawProfile, profile);
  const logo = sanitizeBrandLogoForPack(rawPackLogo(pack), 'logo.import-omitted');
  if (logo.logo) profile.logo = logo.logo.src;
  if (logo.change) changes.push(logo.change);
  const status: BrandKitReceiptStatus = changes.length ? 'repaired' : 'clean';
  return {
    profile,
    receipt: makeReceipt(
      'import',
      status,
      `${profile.name} imported with ${profile.palette.length} color${profile.palette.length === 1 ? '' : 's'}.`,
      {
        filename: options.filename,
        fileSize: options.fileSize,
        profile,
        logo: logo.status,
        changes,
      }
    ),
  };
}

export function buildBlockedBrandKitReceipt(message: string, file?: { name: string; size: number }): BrandKitReceipt {
  return makeReceipt('import', 'blocked', message, { filename: file?.name, fileSize: file?.size });
}

export function buildAppliedBrandKitReceipt(profile: BrandKitProfile): BrandKitReceipt {
  const logo = sanitizeBrandLogoForPack(profile.logo);
  return makeReceipt('apply', 'clean', `${profile.name} was applied to the current scene.`, {
    profile: sanitizeBrandKitProfile(profile),
    logo: logo.status,
  });
}

export function loadBrandKit(storage?: Storage): BrandKitProfile | null {
  const store = storageOrNull(storage);
  if (!store) return null;
  try {
    const text = store.getItem(BRAND_KIT_KEY);
    return text ? sanitizeBrandKitProfile(JSON.parse(text)) : null;
  } catch {
    return null;
  }
}

export function saveBrandKit(profile: BrandKitProfile, storage?: Storage): BrandKitProfile {
  const next = sanitizeBrandKitProfile({ ...profile, updatedAt: Date.now() }, profile);
  const store = storageOrNull(storage);
  if (store) {
    try {
      store.setItem(BRAND_KIT_KEY, JSON.stringify(next));
    } catch {
      // A large logo can exceed storage. The scene can still use the profile this session.
    }
  }
  return next;
}

export function saveBrandLogo(src: string, storage?: Storage): BrandKitProfile {
  const existing = loadBrandKit(storage);
  return saveBrandKit(
    sanitizeBrandKitProfile({
      ...(existing ?? { name: 'My brand', palette: [], headingFont: 'sans', bodyFont: 'sans' }),
      logo: src,
    }),
    storage
  );
}

function collectSceneColors(scene: Scene): string[] {
  const counts = new Map<string, number>();
  for (const match of JSON.stringify(scene.entities).matchAll(/"(#[0-9a-fA-F]{6})"/g)) {
    const color = match[1].toUpperCase();
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  const background = HEX.test(scene.background.toUpperCase()) ? [scene.background.toUpperCase()] : [];
  const used = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([color]) => color);
  return [...new Set([...background, ...used])].slice(0, 8);
}

export function captureBrandKitFromScene(
  scene: Scene,
  logo: string | undefined,
  options: Partial<Pick<BrandKitProfile, 'name' | 'headingFont' | 'bodyFont'>> = {},
  storage?: Storage
): BrandKitProfile {
  const existing = loadBrandKit(storage);
  return sanitizeBrandKitProfile({
    name: options.name ?? existing?.name ?? 'My brand',
    logo: logo || existing?.logo,
    palette: scene.palette?.length ? scene.palette : collectSceneColors(scene),
    headingFont: options.headingFont ?? existing?.headingFont ?? 'sans',
    bodyFont: options.bodyFont ?? existing?.bodyFont ?? 'sans',
    updatedAt: Date.now(),
  });
}

function mapHexString(value: string, colorMap: Map<string, string>): string {
  return colorMap.get(value.toUpperCase()) ?? value;
}

function remapColors(value: unknown, colorMap: Map<string, string>): unknown {
  if (typeof value === 'string') return mapHexString(value, colorMap);
  if (Array.isArray(value)) return value.map((item) => remapColors(item, colorMap));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, remapColors(item, colorMap)]));
}

function isHeadingText(entity: Entity): boolean {
  const label = `${entity.id} ${entity.name ?? ''} ${entity.text ?? ''}`.toLowerCase();
  return (
    (entity.fontSize ?? 0) >= 56 ||
    (entity.weight ?? 0) >= 600 ||
    /headline|title|hero|word|chapter|opener/.test(label)
  );
}

function applyFonts(entities: Entity[], profile: BrandKitProfile): Entity[] {
  return entities.map((entity) => {
    const next: Entity = { ...entity };
    if (next.type === 'text' || next.type === 'dottext') {
      next.font = isHeadingText(next) ? profile.headingFont : profile.bodyFont;
    }
    if (next.children) next.children = applyFonts(next.children, profile);
    return next;
  });
}

export function applyBrandKitToScene(scene: Scene, profile: BrandKitProfile): Scene {
  const brand = sanitizeBrandKitProfile(profile);
  const currentPalette = scene.palette ?? [];
  const colorMap = new Map<string, string>();
  for (let i = 0; i < Math.min(currentPalette.length, brand.palette.length); i++) {
    const from = currentPalette[i]?.toUpperCase();
    const to = brand.palette[i];
    if (from && to && from !== to) colorMap.set(from, to);
  }
  const recolored = colorMap.size ? (remapColors(scene, colorMap) as Scene) : { ...scene };
  const withPalette: Scene = {
    ...recolored,
    palette: brand.palette.length ? brand.palette : undefined,
    entities: applyFonts(recolored.entities, brand),
  };
  return brand.logo ? applyLogoToScene(withPalette, brand.logo) : withPalette;
}
