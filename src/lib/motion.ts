import { useSettingsStore } from '../store/settings';

export function useMotion() {
  const animations = useSettingsStore((s) => s.animations);
  return {
    enabled: animations,
    durationMs: animations ? 180 : 0,
    transition: animations ? 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
    spring: { stiffness: 420, damping: 32 },
  };
}
