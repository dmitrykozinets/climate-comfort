import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container, Title, Text, Badge, Group, Card, Table, Alert, Stack, Tabs, Loader, Center,
} from '@mantine/core';
import { IconAlertCircle, IconChartLine, IconCloud, IconTable } from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import { useRecommendation, useClimate } from '../api/hooks';
import ScoreChart from '../components/ScoreChart';
import ClimateCharts from '../components/ClimateCharts';
import { averageScore, scoreColor, tempColor, rainColor } from '../utils/scoreColor';
import { useTemperatureUnit } from '../utils/TemperatureUnitContext';
import { formatTemperature } from '../utils/formatTemperature';



export default function CityDetail() {
  const { name } = useParams<{ name: string }>();
  const queryClient = useQueryClient();
  const { data: rec, isLoading: recLoading, error: recError } = useRecommendation(name);
  const { data: climate, isLoading: climateLoading } = useClimate(name);
  const { unit } = useTemperatureUnit();

  useEffect(() => {
    if (rec) {
      queryClient.invalidateQueries({ queryKey: ['cities'] });
    }
  }, [rec, queryClient]);

  const avgScore = rec ? averageScore(rec.fullYearTrend) : 0;

  const climateByMonth = useMemo(
    () => new Map(climate?.monthlyData.map((d) => [d.month, d]) ?? []),
    [climate],
  );

  const isLoading = recLoading || climateLoading;

  if (isLoading) {
    return (
      <Container size="md" py="xl">
        <Center py="xl">
          <Stack align="center" gap="md">
            <Loader size="lg" />
            <Text c="dimmed" size="sm">
              {climateLoading ? 'Fetching climate data from weather stations…' : 'Loading…'}
            </Text>
          </Stack>
        </Center>
      </Container>
    );
  }

  if (recError) {
    return (
      <Container size="md" py="xl">
        <Alert icon={<IconAlertCircle />} title="City not found" color="red">
          {(recError as Error).message}
        </Alert>
      </Container>
    );
  }

  if (!rec) return null;

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        {/* Header */}
        <div>
          <Group justify="space-between" align="flex-start">
            <div>
              <Title order={1}>{rec.cityName}</Title>
              {climate && (
                <Text size="sm" c="dimmed" mt={2}>Station: {climate.station}</Text>
              )}
            </div>
            <Badge color={scoreColor(avgScore)} variant="filled" size="xl" radius="sm">
              Avg: {avgScore}
            </Badge>
          </Group>
          <Group mt="sm" gap="sm">
            <Badge color="blue" variant="light" size="lg">
              Best month: {rec.bestMonth}
            </Badge>
            <Badge color="grape" variant="light" size="lg">
              Best season: {rec.bestSeason}
            </Badge>
          </Group>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="comfort" variant="outline">
          <Tabs.List>
            <Tabs.Tab value="comfort" leftSection={<IconChartLine size={16} />}>
              Comfort Scores
            </Tabs.Tab>
            <Tabs.Tab value="climate" leftSection={<IconCloud size={16} />} disabled={!climate}>
              Climate Data
            </Tabs.Tab>
            <Tabs.Tab value="table" leftSection={<IconTable size={16} />}>
              Monthly Detail
            </Tabs.Tab>
          </Tabs.List>

          {/* Tab: Comfort Scores */}
          <Tabs.Panel value="comfort" pt="md">
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Text fw={500} mb="sm">Monthly Comfort Score</Text>
              <ScoreChart data={rec.fullYearTrend} climateData={climate?.monthlyData} />
            </Card>
          </Tabs.Panel>

          {/* Tab: Climate Data */}
          <Tabs.Panel value="climate" pt="md">
            {climate && <ClimateCharts data={climate.monthlyData} />}
          </Tabs.Panel>

          {/* Tab: Monthly Detail Table */}
          <Tabs.Panel value="table" pt="md">
            <Card shadow="sm" padding="lg" radius="md" withBorder>
              <Text fw={500} mb="sm">Monthly Breakdown</Text>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Month</Table.Th>
                    <Table.Th>Score</Table.Th>
                    <Table.Th>Status</Table.Th>
                    {climate && (
                      <>
                        <Table.Th>Avg {unit === 'C' ? '°C' : '°F'}</Table.Th>
                        <Table.Th>High {unit === 'C' ? '°C' : '°F'}</Table.Th>
                        <Table.Th>Rain mm</Table.Th>
                        <Table.Th>Humidity</Table.Th>
                        <Table.Th>Wind km/h</Table.Th>
                        <Table.Th>Sun hrs</Table.Th>
                      </>
                    )}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {rec.fullYearTrend.map((m, i) => {
                    const cd = climateByMonth.get(i + 1);
                    return (
                      <Table.Tr key={m.monthName}>
                        <Table.Td>{m.monthName}</Table.Td>
                        <Table.Td>
                          <Badge color={scoreColor(m.score)} variant="filled">{m.score}</Badge>
                        </Table.Td>
                        <Table.Td>
                          {m.isPrime ? (
                            <Badge color="teal" variant="light">Prime</Badge>
                          ) : (
                            <Text size="sm" c="dimmed">—</Text>
                          )}
                        </Table.Td>
                        {climate && cd && (
                          <>
                            <Table.Td>
                              <Badge variant="light" color={tempColor(cd.tavg)}>
                                {formatTemperature(cd.tavg, unit)}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              <Badge variant="light" color={tempColor(cd.tmax)}>
                                {formatTemperature(cd.tmax, unit)}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              <Badge variant="light" color={rainColor(cd.prcp)}>
                                {cd.prcp.toFixed(0)}
                              </Badge>
                            </Table.Td>
                            <Table.Td>
                              {cd.rhum != null ? `${cd.rhum.toFixed(0)}%` : '—'}
                            </Table.Td>
                            <Table.Td>
                              {cd.wspd != null ? `${cd.wspd.toFixed(1)}` : '—'}
                            </Table.Td>
                            <Table.Td>
                              {cd.tsun != null ? `${(cd.tsun / 60).toFixed(0)}` : '—'}
                            </Table.Td>
                          </>
                        )}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Card>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
