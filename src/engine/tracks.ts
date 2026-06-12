import type { EaseName, Track } from './types';

export const DEFAULT_EASE: EaseName = 'easeInOut';

export const EASE_CHOICES: { value: EaseName; label: string }[] = [
  { value: 'easeInOut', label: 'Ease in/out' },
  { value: 'quintOut', label: 'Quint out' },
  { value: 'quintInOut', label: 'Quint in/out' },
  { value: 'expoOut', label: 'Expo out' },
  { value: 'expoInOut', label: 'Expo in/out' },
  { value: 'backOut', label: 'Back out' },
  { value: 'backInOut', label: 'Back in/out' },
  { value: 'smooth', label: 'Smooth' },
  { value: 'linear', label: 'Linear' },
  { value: 'easeIn', label: 'Ease in' },
  { value: 'easeOut', label: 'Ease out' },
  { value: 'elasticOut', label: 'Elastic out' },
  { value: 'bounceOut', label: 'Bounce out' },
];

export function applyEaseToTrack(track: Track, ease: EaseName): Track {
  return {
    ...track,
    keyframes: track.keyframes.map((kf, index) => (index === 0 ? { ...kf } : { ...kf, ease })),
  };
}

export function easeLabel(ease: Track['keyframes'][number]['ease'] | undefined): string {
  if (Array.isArray(ease)) return 'Custom bezier';
  return EASE_CHOICES.find((c) => c.value === ease)?.label ?? 'Scene default';
}
