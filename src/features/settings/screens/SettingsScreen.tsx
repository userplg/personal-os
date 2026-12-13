import { useState } from 'react';
import { useTheme } from 'styled-components';
import { db } from '@/core/db';
import { buildExport, saveExport } from '@/core/export';
import { setAppearance, useAppearance, type Appearance } from '@/core/lib/appearance';
import { formatBytes } from '@/core/lib/format';
import { isMonitoringEnabled, reportError } from '@/core/monitoring';
import { useSettings, useUpdateSetting, type Settings } from '@/core/settings';
import { isInstalledApp } from '@/core/storage';
import {
  CalendarIcon,
  CoinIcon,
  DatabaseIcon,
  ExportIcon,
  IconBadge,
  ListRow,
  ListSection,
  ScaleIcon,
  Screen,
  SegmentedControl,
  SunIcon,
  type SegmentOption,
} from '@/ui';
import { useStorageStatus } from '../hooks/useStorageStatus';

const WEIGHT_OPTIONS: SegmentOption<Settings['weightUnit']>[] = [
  { value: 'kg', label: 'kg', ariaLabel: 'Kilograms' },
  { value: 'lb', label: 'lb', ariaLabel: 'Pounds' },
];

const CURRENCY_OPTIONS: SegmentOption<Settings['currency']>[] = [
  { value: 'GBP', label: '£', ariaLabel: 'Pounds sterling' },
  { value: 'EUR', label: '€', ariaLabel: 'Euros' },
  { value: 'USD', label: '$', ariaLabel: 'US dollars' },
];

const WEEK_START_OPTIONS: SegmentOption<Settings['weekStart']>[] = [
  { value: 'monday', label: 'Mon', ariaLabel: 'Monday' },
  { value: 'sunday', label: 'Sun', ariaLabel: 'Sunday' },
];

const APPEARANCE_OPTIONS: SegmentOption<Appearance>[] = [
  { value: 'system', label: 'Auto', ariaLabel: 'Match the device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type ExportState = 'idle' | 'working' | 'done' | 'failed';

export function SettingsScreen() {
  const theme = useTheme();
  const settings = useSettings();
  const appearance = useAppearance();
  const updateSetting = useUpdateSetting();
  const { status: storage, refresh: refreshStorage } = useStorageStatus();
  const [exportState, setExportState] = useState<ExportState>('idle');
  const installed = isInstalledApp();

  async function handleExport() {
    setExportState('working');
    try {
      const data = await buildExport(db, __APP_VERSION__);
      const result = await saveExport(data);
      setExportState(result === 'cancelled' ? 'idle' : 'done');
      refreshStorage();
    } catch (error) {
      reportError(error);
      setExportState('failed');
    }
  }

  const exportFooter =
    exportState === 'done'
      ? 'Export ready. Keep it somewhere safe, such as iCloud Drive.'
      : exportState === 'failed'
        ? 'Export failed. Please try again.'
        : 'Saves all your data as a JSON file. On iPhone, choose "Save to Files" to keep a copy in iCloud Drive.';

  const badge = (icon: React.ReactNode, color: string, background: string) => (
    <IconBadge $color={color} $background={background}>
      {icon}
    </IconBadge>
  );

  return (
    <Screen title="Settings" largeTitle={false} backTo="/" backLabel="Home">
      <ListSection
        header="Appearance"
        footer="Auto follows your device's light or dark mode. Saved on this device only."
      >
        <ListRow
          leading={badge(<SunIcon size={18} />, theme.colors.warning, theme.colors.warningSoft)}
          label="Theme"
          control={
            <SegmentedControl
              ariaLabel="Theme"
              options={APPEARANCE_OPTIONS}
              value={appearance}
              onChange={setAppearance}
            />
          }
        />
      </ListSection>

      <ListSection header="Units">
        <ListRow
          leading={badge(<ScaleIcon size={18} />, theme.colors.gym, theme.colors.gymSoft)}
          label="Weight"
          control={
            <SegmentedControl
              ariaLabel="Weight unit"
              options={WEIGHT_OPTIONS}
              value={settings.weightUnit}
              onChange={(value) => void updateSetting('weightUnit', value)}
            />
          }
        />
        <ListRow
          leading={badge(<CoinIcon size={18} />, theme.colors.success, theme.colors.successSoft)}
          label="Currency"
          control={
            <SegmentedControl
              ariaLabel="Currency"
              options={CURRENCY_OPTIONS}
              value={settings.currency}
              onChange={(value) => void updateSetting('currency', value)}
            />
          }
        />
        <ListRow
          leading={badge(<CalendarIcon size={18} />, theme.colors.accent, theme.colors.accentSoft)}
          label="Week starts"
          control={
            <SegmentedControl
              ariaLabel="First day of the week"
              options={WEEK_START_OPTIONS}
              value={settings.weekStart}
              onChange={(value) => void updateSetting('weekStart', value)}
            />
          }
        />
      </ListSection>

      <ListSection header="Data" footer={exportFooter}>
        <ListRow
          leading={badge(
            <DatabaseIcon size={18} />,
            theme.colors.warning,
            theme.colors.warningSoft,
          )}
          label="Storage"
          subtitle={
            storage?.usageBytes != null ? `${formatBytes(storage.usageBytes)} used` : undefined
          }
          detail={
            storage === null
              ? '…'
              : !storage.supported
                ? 'Unknown'
                : storage.persisted
                  ? 'Persistent'
                  : 'Not guaranteed'
          }
        />
        <ListRow
          leading={badge(<ExportIcon size={18} />, theme.colors.accent, theme.colors.accentSoft)}
          label={exportState === 'working' ? 'Exporting…' : 'Export data'}
          tone="accent"
          onClick={() => void handleExport()}
          disabled={exportState === 'working'}
        />
      </ListSection>

      <ListSection
        header="App"
        footer={
          installed
            ? undefined
            : 'To install on iPhone: open this page in Safari, tap Share, then "Add to Home Screen". On Windows: use "Install app" in Edge or Chrome.'
        }
      >
        <ListRow label="Running as" detail={installed ? 'Installed app' : 'Browser tab'} />
        <ListRow label="Crash reporting" detail={isMonitoringEnabled() ? 'On' : 'Off'} />
        <ListRow label="Version" detail={__APP_VERSION__} />
      </ListSection>
    </Screen>
  );
}
