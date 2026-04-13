// formatTemperature.ts
// Helper to format and convert temperature values based on unit
import type { TemperatureUnit } from './TemperatureUnitContext';

export function convertTemp(celsius: number, unit: TemperatureUnit): number {
  return unit === 'C' ? celsius : celsius * 9 / 5 + 32;
}

export function formatTemperature(value: number | null | undefined, unit: TemperatureUnit, opts?: { digits?: number }): string {
  if (value == null || isNaN(value)) return '—';
  const digits = opts?.digits ?? 1;
  const converted = convertTemp(value, unit);
  return `${converted.toFixed(digits)}${unit === 'C' ? '°C' : '°F'}`;
}
