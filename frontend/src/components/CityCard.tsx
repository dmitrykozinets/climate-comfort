import { Card, Text, Badge, Group, Stack } from '@mantine/core';
import { Sparkline } from '@mantine/charts';
import { IconCalendar, IconSun } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { averageScore, scoreColor } from '../utils/scoreColor';
import type { SeasonalRecommendation } from '../api/types';

interface Props {
  rec: SeasonalRecommendation;
}

export default function CityCard({ rec }: Props) {
  const navigate = useNavigate();
  const scores = rec.fullYearTrend.map((m) => m.score);
  const avgScore = averageScore(rec.fullYearTrend);
  const primeCount = rec.fullYearTrend.filter((m) => m.isPrime).length;

  return (
    <Card
      shadow="sm"
      padding="lg"
      radius="md"
      withBorder
      style={{ cursor: 'pointer', transition: 'transform 150ms ease, box-shadow 150ms ease' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = 'var(--mantine-shadow-md)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = '';
        e.currentTarget.style.boxShadow = '';
      }}
      onClick={() => navigate(`/city/${encodeURIComponent(rec.cityName)}`)}
    >
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start">
          <div>
            <Text fw={700} size="lg">{rec.cityName}</Text>
            <Text size="xs" c="dimmed" mt={2}>
              {primeCount} prime month{primeCount !== 1 ? 's' : ''}
            </Text>
          </div>
          <Badge color={scoreColor(avgScore)} variant="filled" size="xl" radius="sm">
            {avgScore}
          </Badge>
        </Group>

        <Sparkline
          h={40}
          data={scores}
          color={scoreColor(avgScore)}
          curveType="natural"
          fillOpacity={0.2}
        />

        <Group gap="lg">
          <Group gap={4}>
            <IconCalendar size={14} style={{ opacity: 0.6 }} />
            <Text size="sm" c="dimmed"><b>{rec.bestMonth}</b></Text>
          </Group>
          <Group gap={4}>
            <IconSun size={14} style={{ opacity: 0.6 }} />
            <Text size="sm" c="dimmed"><b>{rec.bestSeason}</b></Text>
          </Group>
        </Group>
      </Stack>
    </Card>
  );
}
