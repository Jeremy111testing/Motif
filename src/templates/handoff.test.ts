import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import { TEMPLATES } from './index';
import { findFirstEntityPath, templateHandoffFor } from './handoff';

function template(id: string) {
  const found = TEMPLATES.find((item) => item.id === id);
  if (!found) throw new Error(`Missing template ${id}`);
  return found;
}

function pathExists(scene: Scene, path: string | null): boolean {
  if (!path) return false;
  const [topId, childId] = path.split(':');
  const top = scene.entities.find((entity) => entity.id === topId);
  if (!childId) return !!top;
  return !!top?.children?.some((child) => child.id === childId);
}

describe('template home handoff', () => {
  it('sends logo reveals without a custom logo to the Logo tab', () => {
    const handoff = templateHandoffFor(template('lg-dot-assembly'), false);

    expect(handoff).toEqual({ sideTab: 'logo', selectedId: null });
  });

  it('selects the logo slot when the user already uploaded a logo', () => {
    const tpl = template('lg-dot-assembly');
    const handoff = templateHandoffFor(tpl, true);

    expect(handoff).toEqual({ sideTab: 'layers', selectedId: 'lg-da-logo' });
    expect(pathExists(tpl.scene, handoff.selectedId)).toBe(true);
  });

  it('opens title-card starters on the main headline', () => {
    const tpl = template('tc-kicker-headline');
    const handoff = templateHandoffFor(tpl, false);

    expect(handoff).toEqual({ sideTab: 'layers', selectedId: 'tc-kh-headline' });
    expect(pathExists(tpl.scene, handoff.selectedId)).toBe(true);
  });

  it('opens product UI starters on the editable product surface', () => {
    const tpl = template('gl-hotkey');
    const handoff = templateHandoffFor(tpl, false);

    expect(handoff).toEqual({ sideTab: 'layers', selectedId: 'gl-spot-chip' });
    expect(pathExists(tpl.scene, handoff.selectedId)).toBe(true);
  });

  it('can find nested editable paths for grouped template objects', () => {
    const scene: Scene = {
      name: 'Grouped',
      width: 100,
      height: 100,
      duration: 1,
      fps: 60,
      background: '#000',
      entities: [
        {
          id: 'card',
          type: 'group',
          x: 50,
          y: 50,
          children: [{ id: 'title', type: 'text', x: 0, y: 0, text: 'Hello', fontSize: 24 }],
        },
      ],
    };

    expect(findFirstEntityPath(scene, (entity) => entity.type === 'text')).toBe('card:title');
  });
});
