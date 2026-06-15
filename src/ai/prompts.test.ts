import { describe, expect, it } from 'vitest';
import { buildEditPrompt, buildGeneratePrompt, SCENE_SYSTEM_PROMPT, workspaceContextForScene } from './prompts';

describe('SCENE_SYSTEM_PROMPT', () => {
  it('teaches entity clip ranges without making them keyframe-track properties', () => {
    expect(SCENE_SYSTEM_PROMPT).toContain('in/out are lifetime gates');
    expect(SCENE_SYSTEM_PROMPT).toContain('"in" is inclusive; "out" is exclusive');
    expect(SCENE_SYSTEM_PROMPT).toContain('do not rely on a late first');
    expect(SCENE_SYSTEM_PROMPT).not.toContain('ALL numeric fields are animatable');
  });
});

describe('buildGeneratePrompt', () => {
  it('includes workspace context for new scenes on the current canvas', () => {
    const prompt = buildGeneratePrompt(
      'make a launch loop for our mobile app',
      workspaceContextForScene(
        {
          width: 1080,
          height: 1920,
          fps: 60,
          background: '#101014',
          palette: ['#D97757', '#F2F2F2'],
          defaultEase: 'quintOut',
          audio: { theme: 'pulse' },
        },
        true,
        'bounce'
      )
    );

    expect(prompt).toContain('WORKSPACE CONTEXT');
    expect(prompt).toContain('"width": 1080');
    expect(prompt).toContain('"height": 1920');
    expect(prompt).toContain('"aspectPreset": "vertical"');
    expect(prompt).toContain('"palette"');
    expect(prompt).toContain('"defaultEase": "quintOut"');
    expect(prompt).toContain('"loopMode": "bounce"');
  });

  it('can include saved brand kit defaults without edit-only scope', () => {
    const prompt = buildGeneratePrompt('make a branded product reveal', {
      workspace: workspaceContextForScene(
        {
          width: 1920,
          height: 1080,
          fps: 60,
          background: '#101014',
          palette: ['#0A0A0B'],
        },
        false,
        'wrap'
      ),
      sceneDefaults: {
        palette: ['#0A0A0B'],
        brandKit: {
          name: 'DeckCo',
          palette: ['#0A0A0B', '#FF3366'],
          headingFont: 'serif',
          bodyFont: 'mono',
          hasLogo: true,
        },
      },
    });

    expect(prompt).toContain('"brandKit"');
    expect(prompt).toContain('"name": "DeckCo"');
    expect(prompt).toContain('"bodyFont": "mono"');
    expect(prompt).not.toContain('primarySelection');
    expect(prompt).not.toContain('sourceTemplate');
  });
});

describe('buildEditPrompt', () => {
  it('includes editor context for scoped AI edits', () => {
    const prompt = buildEditPrompt(
      'make this slower',
      '{"name":"Scene","entities":[]}',
      {
        workspace: workspaceContextForScene(
          {
            width: 1920,
            height: 1080,
            fps: 60,
            background: 'transparent',
            palette: ['#D97757'],
            defaultEase: 'quintOut',
            audio: { theme: 'air' },
          },
          true,
          'bounce'
        ),
        sourceTemplate: {
          id: 'lg-dot-assembly',
          label: 'Dot Assembly',
          category: 'Logo reveals',
          vibe: 'warm',
          tagline: 'Scattered points sweep in and assemble into the logo',
          intent: 'logo-reveal',
          bestFor: 'Brand openers, product intros, and app splash motion',
          editFocus: ['Upload logo', 'Edit caption', 'Tune reveal timing'],
          recommendedExportPresetId: 'hd-product',
          hasLogoSlot: true,
        },
        primarySelection: 'headline',
        selectedIds: ['headline'],
        selectedKeyframes: [{ entityId: 'headline', property: 'y', index: 1 }],
        selectedCue: null,
        playhead: 1.25,
        loop: true,
        loopMode: 'bounce',
        sceneDefaults: {
          palette: ['#D97757'],
          defaultEase: 'quintOut',
          audio: { theme: 'air' },
        },
      }
    );

    expect(prompt).toContain('EDITOR CONTEXT');
    expect(prompt).toContain('"workspace"');
    expect(prompt).toContain('"primarySelection": "headline"');
    expect(prompt).toContain('"playhead": 1.25');
    expect(prompt).toContain('"sourceTemplate"');
    expect(prompt).toContain('"intent": "logo-reveal"');
    expect(prompt).toContain('"recommendedExportPresetId": "hd-product"');
    expect(prompt).toContain('"hasLogoSlot": true');
    expect(prompt).toContain('Treat sourceTemplate as design-intent guidance');
    expect(prompt).toContain('preserve its intent, logo slots, and sceneDefaults');
  });
});
