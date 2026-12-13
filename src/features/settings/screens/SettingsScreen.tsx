import { useRef, useState } from 'react';
import { useTheme } from 'styled-components';
import { db } from '@/core/db';
import {
  buildExport,
  countRecords,
  ImportError,
  importData,
  parseExport,
  readFileText,
  saveExport,
} from '@/core/export';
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
  ImportIcon,
  ListRow,
  ListSection,
  ScaleIcon,
  Screen,
  SegmentedControl,
  SunIcon,
  type SegmentOption,
} from '@/ui';
import { RemindersSection } from '../components/RemindersSection';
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

const exportDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function SettingsScreen() {
  const theme = useTheme();
  const settings = useSettings();
  const appearance = useAppearance();
  const updateSetting = useUpdateSetting();
  const { status: storage, refresh: refreshStorage } = useStorageStatus();
  const [exportState, setExportState] = useState<ExportState>('idle');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const installed = isInstalledApp();

  async function handleImport(file: File) {
    setImporting(true);
    setImportMessage(null);
    setExportState('idle');
    try {
      const data = parseExport(await readFileText(file), db.verno);
      const when = Number.isNaN(Date.parse(data.exportedAt))
        ? 'an unknown date'
        : exportDate.format(new Date(data.exportedAt));
      const confirmed = window.confirm(
        `Import ${plural(countRecords(data), 'record')} from the export of ${when}?\n\n` +
          'Nothing in the app is deleted. Where both have the same record, the more recently edited copy is kept.',
      );
      if (!confirmed) return;
      const summary = await importData(db, data);
      setImportMessage(
        `Imported: ${summary.added} added, ${summary.updated} updated, ${summary.kept} already up to date.` +
          (summary.unknownTables.length > 0
            ? ' Some data from a newer version of the app was skipped.'
            : '') +
          " Practice videos aren't in exports: add them again from your camera roll.",
      );
      refreshStorage();
    } catch (error) {
      if (error instanceof ImportError) setImportMessage(error.message);
      else {
        reportError(error);
        setImportMessage('Import failed. Nothing was changed.');
      }
    } finally {
      setImporting(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function handleExport() {
    setImportMessage(null);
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

  const dataFooter =
    importMessage ??
    (exportState === 'done'
      ? 'Export ready. Keep it somewhere safe, such as iCloud Drive.'
      : exportState === 'failed'
        ? 'Export failed. Please try again.'
        : 'Export saves all your data as a JSON file. On iPhone, choose "Save to Files" to keep a copy in iCloud Drive. Import adds a saved export back (nothing is deleted).');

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

      <RemindersSection />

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

      <ListSection header="Data" footer={dataFooter}>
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
          disabled={exportState === 'working' || importing}
        />
        <ListRow
          leading={badge(<ImportIcon size={18} />, theme.colors.accent, theme.colors.accentSoft)}
          label={importing ? 'Importing…' : 'Import data'}
          tone="accent"
          onClick={() => fileInput.current?.click()}
          disabled={importing || exportState === 'working'}
        />
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleImport(file);
          }}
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
