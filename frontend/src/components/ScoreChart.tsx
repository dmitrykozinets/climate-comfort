import { useMemo } from 'react';
import { AreaChart } from '@mantine/charts';
import { Paper, Text, Group, Divider, Stack } from '@mantine/core';
import { Tooltip } from 'recharts';
import type { MonthlyComfort, MeteostatData } from '../api/types';
import { useTemperatureUnit } from '../utils/TemperatureUnitContext';
import { formatTemperature } from '../utils/formatTemperature';

interface Props {
  data: MonthlyComfort[];
  climateData?: MeteostatData[];
  height?: number;
}

function ClimateTooltip({ active, label, payload }: any) {
  const { unit } = useTemperatureUnit();
  if (!active || !payload || payload.length === 0) return null;

  const item = payload.find((p: any) => p.name === 'Score') ?? payload[0];
  if (!item) return null;

  const row = item.payload;

  return (
    <Paper px="md" py="sm" withBorder shadow="md" radius="sm" style={{ pointerEvents: 'none' }}>
      <Text fw={600} mb={4}>{label}</Text>
      <Text c={item.color} fw={700} size="lg">
        Score: {item.value}
      </Text>
      {row._hasClimate && (
        <>
          <Divider my={6} />
          <Stack gap={2}>
            <TooltipRow label="Avg Temp" value={formatTemperature(row._tavg, unit)} />
            <TooltipRow label="High Temp" value={formatTemperature(row._tmax, unit)} />
            <TooltipRow label="Rainfall" value={row._prcp != null ? `${row._prcp.toFixed(0)} mm` : null} />
            <TooltipRow label="Humidity" value={row._rhum != null ? `${row._rhum.toFixed(0)}%` : null} />
            <TooltipRow label="Wind" value={row._wspd != null ? `${row._wspd.toFixed(1)} km/h` : null} />
            <TooltipRow label="Sunshine" value={row._tsun != null ? `${(row._tsun / 60).toFixed(0)} hrs` : null} />
          </Stack>
        </>
      )}
    </Paper>
  );
}

function TooltipRow({ label, value }: { label: string; value: string | null }) {
  if (value == null) return null;
  return (
    <Group justify="space-between" gap="lg">
      <Text size="xs" c="dimmed">{label}</Text>
      <Text size="xs" fw={500}>{value}</Text>
    </Group>
  );
}

export default function ScoreChart({ data, climateData, height = 300 }: Props) {
  const climateByMonth = useMemo(
    () => new Map(climateData?.map((d) => [d.month, d]) ?? []),
    [climateData],
  );

  const chartData = useMemo(() => data.map((d, i) => {
    const cd = climateByMonth.get(i + 1);
    return {
      month: d.monthName.slice(0, 3),
      Score: d.score,
      _hasClimate: cd != null,
      _tavg: cd?.tavg ?? null,
      _tmax: cd?.tmax ?? null,
      _prcp: cd?.prcp ?? null,
      _rhum: cd?.rhum ?? null,
      _wspd: cd?.wspd ?? null,
      _tsun: cd?.tsun ?? null,
    };
  }), [data, climateByMonth]);

  return (
    <AreaChart
      h={height}
      data={chartData}
      dataKey="month"
      series={[{ name: 'Score', color: 'teal.6' }]}
      curveType="natural"
      withDots
      withTooltip={false}
      yAxisProps={{ domain: [0, 100] }}
    >
      <Tooltip content={<ClimateTooltip />} />
    </AreaChart>
  );
}
