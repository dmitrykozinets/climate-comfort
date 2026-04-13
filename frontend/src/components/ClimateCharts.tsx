import { useMemo } from 'react';
import {
  Card, Text, SimpleGrid, Group, Stack, ThemeIcon, RingProgress, Center, Paper,
} from '@mantine/core';
import { BarChart, AreaChart } from '@mantine/charts';
import {
  IconTemperature, IconDroplet, IconWind, IconSun,
} from '@tabler/icons-react';
import type { MeteostatData } from '../api/types';
import { useTemperatureUnit } from '../utils/TemperatureUnitContext';
import { formatTemperature, convertTemp } from '../utils/formatTemperature';

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface Props {
  data: MeteostatData[];
}

function ClimateCharts({ data }: Props) {
  const { unit } = useTemperatureUnit();
  const sorted = useMemo(() => [...data].sort((a, b) => a.month - b.month), [data]);

  const tempData = useMemo(() => sorted.map((d) => ({
    month: MONTH_NAMES[d.month - 1],
    'Avg Temp': convertTemp(d.tavg, unit),
    'High Temp': convertTemp(d.tmax, unit),
  })), [sorted, unit]);

  const rainData = useMemo(() => sorted.map((d) => ({
    month: MONTH_NAMES[d.month - 1],
    Rainfall: d.prcp,
  })), [sorted]);

  // Annual averages
  const avgTemp = sorted.reduce((s, d) => s + d.tavg, 0) / sorted.length;
  const totalRain = sorted.reduce((s, d) => s + d.prcp, 0);
  const validHumidity = sorted.filter((d) => d.rhum != null);
  const avgHumidity = validHumidity.length
    ? validHumidity.reduce((s, d) => s + d.rhum!, 0) / validHumidity.length
    : null;
  const validWind = sorted.filter((d) => d.wspd != null);
  const avgWind = validWind.length
    ? validWind.reduce((s, d) => s + d.wspd!, 0) / validWind.length
    : null;
  const validSun = sorted.filter((d) => d.tsun != null);
  const totalSunHours = validSun.length
    ? validSun.reduce((s, d) => s + d.tsun!, 0) / 60
    : null;

  const unitSuffix = unit === 'C' ? '°C' : '°F';

  return (
    <Stack gap="lg">
      {/* Stats Cards */}
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <StatCard
          icon={<IconTemperature size={22} />}
          color="orange"
          label={`Avg Temperature`}
          value={formatTemperature(avgTemp, unit)}
        />
        <StatCard
          icon={<IconDroplet size={22} />}
          color="blue"
          label="Annual Rainfall"
          value={`${totalRain.toFixed(0)} mm`}
        />
        <StatCard
          icon={<IconWind size={22} />}
          color="cyan"
          label="Avg Wind Speed"
          value={avgWind != null ? `${avgWind.toFixed(1)} km/h` : 'N/A'}
        />
        <StatCard
          icon={<IconSun size={22} />}
          color="yellow"
          label="Annual Sunshine"
          value={totalSunHours != null ? `${totalSunHours.toFixed(0)} hrs` : 'N/A'}
        />
      </SimpleGrid>

      {/* Temperature Chart */}
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Text fw={500} mb="sm">Temperature ({unitSuffix})</Text>
        <AreaChart
          h={250}
          data={tempData}
          dataKey="month"
          series={[
            { name: 'High Temp', color: 'red.4' },
            { name: 'Avg Temp', color: 'orange.5' },
          ]}
          curveType="natural"
          withDots
          valueFormatter={(value) => `${value.toFixed(1)}${unitSuffix}`}
          tooltipProps={{
            content: ({ label, payload, active }) => {
              if (!active || !payload || !payload.length) return null;
              const seriesNames = ['High Temp', 'Avg Temp'];
              const items = payload.filter((item: any) => seriesNames.includes(item.name));
              if (items.length === 0) return null;
              return (
                <Paper px="md" py="sm" withBorder shadow="md" radius="md">
                  <Text fw={600} mb={4}>{label}</Text>
                  {items.map((item: any) => (
                    <Text key={item.name} c={item.color} fz="sm">
                      {item.name}: {Number(item.value).toFixed(1)}{unitSuffix}
                    </Text>
                  ))}
                </Paper>
              );
            },
          }}
        />
      </Card>

      {/* Rainfall Chart */}
      <Card shadow="sm" padding="lg" radius="md" withBorder>
        <Text fw={500} mb="sm">Monthly Rainfall (mm)</Text>
        <BarChart
          h={250}
          data={rainData}
          dataKey="month"
          series={[{ name: 'Rainfall', color: 'blue.5' }]}
        />
      </Card>

      {/* Humidity Ring */}
      {avgHumidity != null && (
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Text fw={500} mb="sm">Average Humidity</Text>
          <Center>
            <RingProgress
              size={160}
              thickness={14}
              roundCaps
              sections={[{ value: avgHumidity, color: 'cyan' }]}
              label={
                <Center>
                  <Text fw={700} size="xl">{avgHumidity.toFixed(0)}%</Text>
                </Center>
              }
            />
          </Center>
        </Card>
      )}
    </Stack>
  );
}

export default ClimateCharts;

function StatCard({ icon, color, label, value }: {
  icon: React.ReactNode;
  color: string;
  label: string;
  value: string;
}) {
  return (
    <Card shadow="sm" padding="md" radius="md" withBorder>
      <Group gap="sm">
        <ThemeIcon variant="light" color={color} size="lg" radius="md">
          {icon}
        </ThemeIcon>
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>{label}</Text>
          <Text fw={700} size="lg">{value}</Text>
        </div>
      </Group>
    </Card>
  );
}
