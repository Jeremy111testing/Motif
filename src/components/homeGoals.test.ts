import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../templates';
import { getTemplateIntent } from '../templates/intent';
import { HOME_GOALS } from './homeGoals';

describe('HOME_GOALS', () => {
  it('routes every template-backed goal to a bundled template', () => {
    const templateIds = new Set(TEMPLATES.map((template) => template.id));
    const missing = HOME_GOALS.filter((goal) => goal.templateId && !templateIds.has(goal.templateId));

    expect(missing).toEqual([]);
  });

  it('has an action for every goal card', () => {
    expect(HOME_GOALS.every((goal) => goal.templateId || goal.canvas)).toBe(true);
  });

  it('connects template-backed goals to intent metadata', () => {
    const templatesById = new Map(TEMPLATES.map((template) => [template.id, template]));
    const missingIntent = HOME_GOALS.filter((goal) => {
      const template = goal.templateId ? templatesById.get(goal.templateId) : null;
      return template ? !getTemplateIntent(template).id : false;
    });

    expect(missingIntent).toEqual([]);
  });
});
