import type { MonthlyComfort } from '../api/types';

export function averageScore(trend: MonthlyComfort[]): number {
  return Math.round(trend.reduce((s, m) => s + m.score, 0) / trend.length);
}

export function scoreColor(score: number): string {
  if (score >= 75) return 'teal';
  if (score >= 50) return 'yellow';
  return 'red';
}

export function tempColor(temp: number): string {
  if (temp >= 30) return 'red';
  if (temp >= 22) return 'orange';
  if (temp >= 10) return 'teal';
  return 'blue';
}

export function rainColor(rain: number): string {
  if (rain >= 150) return 'blue';
  if (rain >= 80) return 'cyan';
  return 'teal';
}
