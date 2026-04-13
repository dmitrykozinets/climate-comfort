import type { CitiesResponse, CityClimate, ErrorResponse, SeasonalRecommendation } from './types';

const BASE = '/api/v1';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err: ErrorResponse = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message);
  }
  return res.json() as Promise<T>;
}

export async function fetchCities(): Promise<CitiesResponse> {
  const res = await fetch(`${BASE}/cities`);
  return handleResponse<CitiesResponse>(res);
}

export async function fetchRecommendation(city: string): Promise<SeasonalRecommendation> {
  const res = await fetch(`${BASE}/recommendation?city=${encodeURIComponent(city)}`);
  return handleResponse<SeasonalRecommendation>(res);
}

export async function fetchClimate(city: string): Promise<CityClimate> {
  const res = await fetch(`${BASE}/climate?city=${encodeURIComponent(city)}`);
  return handleResponse<CityClimate>(res);
}
