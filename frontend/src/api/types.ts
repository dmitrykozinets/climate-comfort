export interface MonthlyComfort {
  monthName: string;
  score: number;
  isPrime: boolean;
}

export interface SeasonalRecommendation {
  cityName: string;
  bestMonth: string;
  bestSeason: string;
  fullYearTrend: MonthlyComfort[];
}

export interface MeteostatData {
  month: number;
  tavg: number;
  tmax: number;
  prcp: number;
  rhum?: number | null;
  wspd?: number | null;
  tsun?: number | null;
}

export interface CityClimate {
  name: string;
  station: string;
  monthlyData: MeteostatData[];
}

export interface CitiesResponse {
  cities: string[];
}

export interface ErrorResponse {
  message: string;
}
