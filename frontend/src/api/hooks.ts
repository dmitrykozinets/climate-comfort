import { useQuery } from '@tanstack/react-query';
import { fetchCities, fetchClimate, fetchRecommendation } from './client';

export function useCities() {
  return useQuery({
    queryKey: ['cities'],
    queryFn: fetchCities,
  });
}

export function useRecommendation(city: string | undefined) {
  return useQuery({
    queryKey: ['recommendation', city],
    queryFn: () => fetchRecommendation(city!),
    enabled: !!city,
  });
}

export function useClimate(city: string | undefined) {
  return useQuery({
    queryKey: ['climate', city],
    queryFn: () => fetchClimate(city!),
    enabled: !!city,
  });
}
