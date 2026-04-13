import { useState } from 'react';
import { SegmentedControl } from '@mantine/core';
import { TemperatureUnitProvider, useTemperatureUnit } from '../utils/TemperatureUnitContext';
import {
  AppShell, Group, Title, Anchor, ActionIcon, TextInput, useMantineColorScheme, Box, Text,
} from '@mantine/core';
import { IconSun, IconMoon, IconPlane, IconSearch } from '@tabler/icons-react';
import { Link, Outlet, useNavigate } from 'react-router-dom';

function LayoutContent() {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const handleSearch = () => {
    const trimmed = search.trim();
    if (trimmed) {
      navigate(`/city/${encodeURIComponent(trimmed)}`);
      setSearch('');
    }
  };

  const { unit, setUnit } = useTemperatureUnit();
  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header
        style={{
          background: colorScheme === 'dark'
            ? 'linear-gradient(135deg, var(--mantine-color-dark-7), var(--mantine-color-dark-8))'
            : 'linear-gradient(135deg, var(--mantine-color-blue-0), var(--mantine-color-teal-0))',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group h="100%" px="md" justify="space-between">
          <Group renderRoot={(props) => <Link to="/" {...props} />} style={{ textDecoration: 'none', color: 'inherit' }}>
            <IconPlane size={28} stroke={1.5} />
            <Title order={3}>Climate Comfort</Title>
          </Group>

          <Group gap="sm">
            <TextInput
              placeholder="Look up any city…"
              leftSection={<IconSearch size={16} />}
              size="sm"
              w={220}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              styles={{ input: { borderRadius: 'var(--mantine-radius-xl)' } }}
            />
            <SegmentedControl
              value={unit}
              onChange={(v) => setUnit(v as 'C' | 'F')}
              data={[
                { label: '°C', value: 'C' },
                { label: '°F', value: 'F' },
              ]}
              size="sm"
              style={{ minWidth: 80 }}
            />
            <Anchor component={Link} to="/" underline="never" size="sm" fw={500}>Home</Anchor>
            <Anchor component={Link} to="/compare" underline="never" size="sm" fw={500}>Compare</Anchor>
            <ActionIcon variant="default" onClick={toggleColorScheme} size="lg" radius="xl">
              {colorScheme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            </ActionIcon>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>

      <Box component="footer" py="md" px="md" ta="center">
        <Text size="xs" c="dimmed">
          Climate Comfort — Powered by 30-year Meteostat normals &amp; OpenStreetMap geocoding
        </Text>
      </Box>
    </AppShell>
  );
}

export default function Layout() {
  return (
    <TemperatureUnitProvider>
      <LayoutContent />
    </TemperatureUnitProvider>
  );
}
