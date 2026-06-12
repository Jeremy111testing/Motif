import { describe, expect, it } from 'vitest';
import { COMMANDS, filterCommands } from './commands';

describe('command registry', () => {
  it('keeps command ids unique', () => {
    const ids = COMMANDS.map((command) => command.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ranks direct title matches above keyword-only matches', () => {
    expect(filterCommands(COMMANDS, 'export')[0]?.id).toBe('open-export');
  });

  it('finds commands by product intent keywords', () => {
    expect(filterCommands(COMMANDS, 'reel')[0]?.id).toBe('new-vertical');
    expect(filterCommands(COMMANDS, 'brand')[0]?.id).toBe('add-logo-image');
    expect(filterCommands(COMMANDS, 'ai edit')[0]?.id).toBe('open-assist');
  });

  it('returns the starter set for an empty query', () => {
    expect(filterCommands(COMMANDS, '', 6).map((command) => command.id)).toEqual([
      'new-wide',
      'new-vertical',
      'add-text',
      'add-logo-image',
      'open-assist',
      'open-export',
    ]);
  });
});
