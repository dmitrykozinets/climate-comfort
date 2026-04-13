import { useState } from 'react';
import {
  Container, Title, Text, TextInput, SimpleGrid, Skeleton, Alert,
  Box, Button, Group, useMantineColorScheme,
} from '@mantine/core';
import { IconSearch, IconAlertCircle, IconMapPin } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useCities } from '../api/hooks';
import CityCard from '../components/CityCard';
import type { SeasonalRecommendation } from '../api/types';
import { useQueries } from '@tanstack/react-query';
import { fetchRecommendation } from '../api/client';

export default function Home() {
  const navigate = useNavigate();
  const { colorScheme } = useMantineColorScheme();
  const { data: citiesData, error: citiesError } = useCities();
  const cities = citiesData?.cities ?? [];
  const [searchValue, setSearchValue] = useState('');

  const recommendations = useQueries({
    queries: cities.map((city) => ({
      queryKey: ['recommendation', city],
      queryFn: () => fetchRecommendation(city),
      staleTime: 5 * 60 * 1000,
    })),
  });

  const loadedRecs = recommendations
    .filter((q) => q.isSuccess)
    .map((q) => q.data as SeasonalRecommendation);

  const allLoading = recommendations.some((q) => q.isLoading);

  const handleExplore = () => {
    const trimmed = searchValue.trim();
    if (trimmed) {
      navigate(`/city/${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <>
      {/* Hero Section */}
      <Box
        py={60}
        style={{
          background: colorScheme === 'dark'
            ? 'linear-gradient(160deg, var(--mantine-color-dark-8) 0%, var(--mantine-color-dark-6) 100%)'
            : 'linear-gradient(160deg, var(--mantine-color-blue-0) 0%, var(--mantine-color-teal-0) 100%)',
        }}
      >
        <Container size="md" ta="center">
          <Title order={1} size="2.5rem" fw={800} mb="xs">
            Where should you travel next?
          </Title>
          <Text size="lg" c="dimmed" maw={600} mx="auto" mb="xl">
            Explore climate comfort scores for any city on Earth — powered by 30 years of weather data.
            Find your perfect travel month.
          </Text>

          <Group justify="center" maw={500} mx="auto">
            <TextInput
              flex={1}
              placeholder="Try any city — Bangkok, Reykjavik, Lima…"
              leftSection={<IconMapPin size={18} />}
              size="lg"
              value={searchValue}
              onChange={(e) => setSearchValue(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleExplore()}
              styles={{ input: { borderRadius: 'var(--mantine-radius-xl)' } }}
            />
            <Button
              size="lg"
              radius="xl"
              leftSection={<IconSearch size={18} />}
              onClick={handleExplore}
            >
              Explore
            </Button>
          </Group>
        </Container>
      </Box>

      {/* City Grid */}
      <Container size="lg" py="xl">
        <Title order={2} mb="xs">Popular cities</Title>
        <Text c="dimmed" mb="lg" size="sm">
          Pre-loaded destinations — click any card for the full breakdown.
        </Text>

        {citiesError && (
          <Alert icon={<IconAlertCircle />} title="Error" color="red" mb="lg">
            {(citiesError as Error).message}
          </Alert>
        )}

        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {allLoading && cities.length === 0
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={160} radius="md" />)
            : loadedRecs.map((rec) => <CityCard key={rec.cityName} rec={rec} />)}
        </SimpleGrid>
      </Container>
    </>
  );
}
