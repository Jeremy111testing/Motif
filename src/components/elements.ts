import type { Entity, EntityType } from '../engine/types';

/** The add-an-element catalog, shared by the sidebar Elements tab. */
export const ELEMENTS: { type: EntityType; glyph: string; label: string; defaults: Partial<Entity> }[] = [
  { type: 'circle', glyph: '●', label: 'Circle', defaults: { radius: 80, fill: '#D97757' } },
  { type: 'ring', glyph: '○', label: 'Ring', defaults: { radius: 120, strokeWidth: 3, stroke: '#F2F2F2', sweep: 360 } },
  { type: 'rect', glyph: '▭', label: 'Rectangle', defaults: { w: 220, h: 140, cornerRadius: 16, fill: '#7C8EA0' } },
  { type: 'line', glyph: '─', label: 'Line', defaults: { x2: 1210, y2: 540, stroke: '#F2F2F2', strokeWidth: 3 } },
  { type: 'polygon', glyph: '⬡', label: 'Polygon', defaults: { sides: 6, radius: 90, fill: '#7A8B6F' } },
  { type: 'star', glyph: '✶', label: 'Star', defaults: { sides: 5, radius: 90, innerRadius: 40, fill: '#D9B98A' } },
  { type: 'text', glyph: 'T', label: 'Text', defaults: { text: 'Headline', fontSize: 72, fill: '#F2F2F2', font: 'sans', weight: 600 } },
  { type: 'wave', glyph: '∿', label: 'Wave', defaults: { width: 900, amplitude: 40, frequency: 2.2, speed: 0.7, stroke: '#D97757', strokeWidth: 3 } },
  { type: 'blob', glyph: '⬭', label: 'Blob', defaults: { radius: 140, wobble: 0.12, detail: 9, speed: 0.7, fill: '#D97757' } },
  { type: 'orb', glyph: '◉', label: 'Orb', defaults: { radius: 130, aura: 120, fill: '#4D9FFF', wobble: 0.05, detail: 10, speed: 0.9 } },
  { type: 'aurora', glyph: '◌', label: 'Aurora', defaults: { w: 1400, h: 800, blobs: 4, spread: 420, speed: 0.5, colors: ['#5B8CFF', '#9B5BFF', '#FF5B8C'], blend: 'screen' } },
  { type: 'glass', glyph: '▢', label: 'Glass panel', defaults: { w: 560, h: 340, cornerRadius: 20, borderFrom: '#8A8AFF', borderTo: '#26262E', shine: -1 } },
  { type: 'dotgrid', glyph: '⋮⋮', label: 'Dot grid', defaults: { rows: 8, cols: 12, spacing: 90, dotRadius: 2.5, fill: '#2E2E33', rippleAmp: 0.8, rippleSpeed: 0.6 } },
  { type: 'linegrid', glyph: '⊞', label: 'Line grid', defaults: { w: 1200, h: 700, spacing: 90, stroke: '#2E2E33', strokeWidth: 1, ticks: true, tickSize: 5 } },
  { type: 'particles', glyph: '✧', label: 'Particles', defaults: { count: 60, spread: 600, sizeMin: 1, sizeMax: 3, speed: 12, direction: -90, fill: '#8A8A92' } },
  { type: 'polyline', glyph: '〰', label: 'Path', defaults: { points: [700, 600, 900, 420, 1100, 560, 1260, 440], smooth: true, stroke: '#F2F2F2', strokeWidth: 2.5 } },
  { type: 'dottext', glyph: '⣿', label: 'Dot text', defaults: { text: 'MOTIF', fontSize: 160, weight: 700, font: 'sans', fill: '#F2F2F2', dotRadius: 3.4, spacing: 11, progress: 1, scatter: 260 } },
  { type: 'image', glyph: '🖼', label: 'Logo / image', defaults: { w: 420, logoSlot: true } },
  { type: 'dotimage', glyph: '⠿', label: 'Dot logo', defaults: { w: 560, spacing: 9, dotRadius: 3, progress: 1, scatter: 300, logoSlot: true, colorMode: 'source' } },
  {
    type: 'group',
    glyph: '⧉',
    label: 'Group',
    defaults: {
      children: [
        { id: 'child-a', type: 'circle', x: -70, y: 0, radius: 26, fill: '#D97757' },
        { id: 'child-b', type: 'circle', x: 0, y: 0, radius: 26, fill: '#7C8EA0' },
        { id: 'child-c', type: 'circle', x: 70, y: 0, radius: 26, fill: '#7A8B6F' },
      ],
    },
  },
];
