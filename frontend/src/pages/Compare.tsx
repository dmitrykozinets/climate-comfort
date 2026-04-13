import { useMemo, useState } from 'react';
import {
  Container, Title, Text, Card, SimpleGrid, Badge, Group, Stack, Alert,
  SegmentedControl, TagsInput,
} from '@mantine/core';
import { LineChart, RadarChart } from '@mantine/charts';
import { IconAlertCircle } from '@tabler/icons-react';
import { useQueries } from '@tanstack/react-query';
import { useCities } from '../api/hooks';
import { fetchRecommendation, fetchClimate } from '../api/client';
import { averageScore, scoreColor } from '../utils/scoreColor';
import { useTemperatureUnit } from '../utils/TemperatureUnitContext';
import { formatTemperature, convertTemp } from '../utils/formatTemperature';
import type { SeasonalRecommendation, CityClimate } from '../api/types';

const COLORS = ['teal.6', 'blue.6', 'orange.6', 'grape.6'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

type ChartMode = 'score' | 'temp' | 'rain';

function Compare() {
  const { data: citiesData } = useCities();
  const suggestions = citiesData?.cities ?? [];
  const [selected, setSelected] = useState<string[]>([]);
  const [chartMode, setChartMode] = useState<ChartMode>('score');
  const { unit } = useTemperatureUnit();

  // Fetch recommendations
  const recQueries = useQueries({
    queries: selected.map((city) => ({
      queryKey: ['recommendation', city],
      queryFn: () => fetchRecommendation(city),
      staleTime: 5 * 60 * 1000,
    })),
  });

  // Fetch climate data
  const climateQueries = useQueries({
    queries: selected.map((city) => ({
      queryKey: ['climate', city],
      queryFn: () => fetchClimate(city),
      staleTime: 5 * 60 * 1000,
    })),
  });

  const loadedRecs = recQueries
    .filter((q) => q.isSuccess)
    .map((q) => q.data as SeasonalRecommendation);

  const loadedClimates = climateQueries
    .filter((q) => q.isSuccess)
    .map((q) => q.data as CityClimate);

  const hasError = recQueries.some((q) => q.isError) || climateQueries.some((q) => q.isError);

  // Build line chart data based on mode
  const chartData = useMemo(() => SHORT_MONTHS.map((month, i) => {
    const row: Record<string, string | number> = { month };
    if (chartMode === 'score') {
      loadedRecs.forEach((rec) => {
        const mc = rec.fullYearTrend[i];
        if (mc) row[rec.cityName] = mc.score;
      });
    } else {
      loadedClimates.forEach((c) => {
        const md = c.monthlyData.find((d) => d.month === i + 1);
        if (md) {
          row[c.name] = chartMode === 'temp'
            ? convertTemp(md.tavg, unit)
            : md.prcp;
        }
      });
    }
    return row;
  }), [chartMode, loadedRecs, loadedClimates, unit]);

  const cityNames = chartMode === 'score'
    ? loadedRecs.map((r) => r.cityName)
    : loadedClimates.map((c) => c.name);

  const series = cityNames.map((name, i) => ({
    name,
    color: COLORS[i % COLORS.length],
  }));

  // Build radar chart data (annual averages across dimensions)
  const radarData = useMemo(
    () => loadedClimates.length > 0 ? buildRadarData(loadedRecs, loadedClimates) : [],
    [loadedRecs, loadedClimates],
  );

  const chartLabel: Record<ChartMode, string> = {
    score: 'Comfort Score (0-100)',
    temp: `Avg Temperature (${unit === 'C' ? '°C' : '°F'})`,
    rain: 'Rainfall (mm)',
  };

  return (
    <Container size="lg" py="xl">
      <Title order={1} mb="xs">Compare Cities</Title>
      <Text c="dimmed" mb="lg">
        Select up to 4 cities to compare — type any city name, even ones not pre-loaded.
      </Text>

      <TagsInput
        data={suggestions}
        value={selected}
        onChange={(val) => setSelected(val.slice(0, 4))}
        placeholder={selected.length < 4 ? 'Type a city name and press Enter…' : 'Max 4 cities'}
        maxTags={4}
        mb="xl"
        size="md"
      />

      {hasError && (
        <Alert icon={<IconAlertCircle />} title="Error" color="red" mb="lg">
          Failed to load data for one or more cities.
        </Alert>
      )}

      {loadedRecs.length > 0 && (
        <Stack gap="lg" mb="xl">
          {/* Mode Switcher */}
          <Group justify="space-between" align="flex-end">
            <Text fw={500}>{chartLabel[chartMode]}</Text>
            <SegmentedControl
              value={chartMode}
              onChange={(v) => setChartMode(v as ChartMode)}
              data={[
                { label: 'Comfort', value: 'score' },
                { label: 'Temperature', value: 'temp' },
                { label: 'Rainfall', value: 'rain' },
              ]}
              size="sm"
            />
          </Group>

          {/* Line Chart */}
          <Card shadow="sm" padding="lg" radius="md" withBorder>
            <LineChart
              h={350}
              data={chartData}
              dataKey="month"
              series={series}
              curveType="natural"
              withDots
              yAxisProps={chartMode === 'score' ? { domain: [0, 100] } : undefined}
            />
          </Card>

          {/* Radar Chart */}
          {radarData.length > 0 && (
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Text fw={500} mb="sm">Climate Profile Comparison</Text>
              <RadarChart
                h={350}
                data={radarData}
                dataKey="dimension"
                series={cityNames.map((name, i) => ({
                  name,
                  color: COLORS[i % COLORS.length],
                  opacity: 0.2,
                }))}
                withPolarRadiusAxis
              />
            </Card>
          )}
        </Stack>
      )}

      {/* Summary Cards */}
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
        {loadedRecs.map((rec) => {
          const avg = averageScore(rec.fullYearTrend);
          const cl = loadedClimates.find((c) => c.name === rec.cityName);
          const avgTemp = cl
            ? (cl.monthlyData.reduce((s, d) => s + d.tavg, 0) / cl.monthlyData.length).toFixed(1)
            : null;
          const totalRain = cl
            ? cl.monthlyData.reduce((s, d) => s + d.prcp, 0).toFixed(0)
            : null;

          return (
            <Card key={rec.cityName} shadow="sm" padding="lg" radius="md" withBorder>
              <Stack gap="xs">
                <Group justify="space-between">
                  <Text fw={600} size="lg">{rec.cityName}</Text>
                  <Badge color={scoreColor(avg)} variant="filled" size="lg">{avg}</Badge>
                </Group>
                <Text size="sm">Best month: <b>{rec.bestMonth}</b></Text>
                <Text size="sm">Best season: <b>{rec.bestSeason}</b></Text>
                {avgTemp && (
                  <Text size="sm" c="dimmed">
                    Avg temp: {formatTemperature(Number(avgTemp), unit)} · Rain: {totalRain} mm/yr
                  </Text>
                )}
              </Stack>
            </Card>
          );
        })}
      </SimpleGrid>
    </Container>
  );
}

export default Compare;

/**
 * Normalize values to 0-100 scale for radar chart.
 * Dimensions: Comfort, Temperature, Low Rain, Sunshine, Calm Wind.
 */
function buildRadarData(recs: SeasonalRecommendation[], climates: CityClimate[]) {
  const dimensions = ['Comfort', 'Warmth', 'Dryness', 'Sunshine', 'Calm'];

  return dimensions.map((dimension) => {
    const row: Record<string, string | number> = { dimension };
    climates.forEach((c) => {
      const rec = recs.find((r) => r.cityName === c.name);
      const data = c.monthlyData;
      switch (dimension) {
        case 'Comfort':
          row[c.name] = rec ? averageScore(rec.fullYearTrend) : 0;
          break;
        case 'Warmth': {
          const avg = data.reduce((s, d) => s + d.tavg, 0) / data.length;
          row[c.name] = Math.round(Math.min(100, Math.max(0, (avg / 35) * 100)));
          break;
        }
        case 'Dryness': {
          const totalRain = data.reduce((s, d) => s + d.prcp, 0);
          row[c.name] = Math.round(Math.max(0, 100 - (totalRain / 2000) * 100));
          break;
        }
        case 'Sunshine': {
          const sunData = data.filter((d) => d.tsun != null);
          if (sunData.length === 0) { row[c.name] = 50; break; }
          const totalHrs = sunData.reduce((s, d) => s + d.tsun!, 0) / 60;
          row[c.name] = Math.round(Math.min(100, (totalHrs / 3000) * 100));
          break;
        }
        case 'Calm': {
          const windData = data.filter((d) => d.wspd != null);
          if (windData.length === 0) { row[c.name] = 50; break; }
          const avgWind = windData.reduce((s, d) => s + d.wspd!, 0) / windData.length;
          row[c.name] = Math.round(Math.max(0, 100 - (avgWind / 30) * 100));
          break;
        }
      }
    });
    return row;
  });
}
