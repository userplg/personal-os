import { useState } from 'react';
import { useTheme } from 'styled-components';
import {
  disableReminders,
  enableReminders,
  pushSupported,
  ReminderError,
  sendTestReminder,
  useReminderConfig,
} from '@/core/reminders';
import { reportError } from '@/core/monitoring';
import {
  BookIcon,
  IconBadge,
  ListRow,
  ListSection,
  SegmentedControl,
  TextFieldRow,
  type SegmentOption,
} from '@/ui';

type OnOff = 'off' | 'on';

const ON_OFF: SegmentOption<OnOff>[] = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
];

const SCHEDULE =
  "A notification at 9am, then every 2 hours until 9pm, until you've done today's lesson.";

/** Settings → Reminders: the daily learning reminder for this device. */
export function RemindersSection() {
  const theme = useTheme();
  const config = useReminderConfig();
  const [keyInput, setKeyInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const supported = pushSupported();

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await action());
    } catch (error) {
      if (error instanceof ReminderError) setMessage(error.message);
      else {
        reportError(error);
        setMessage('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  function change(value: OnOff) {
    if (value === 'on') {
      const key = keyInput.trim() || config.token;
      if (!key) {
        setMessage('Enter your reminder key first.');
        return;
      }
      void run(async () => {
        await enableReminders(key);
        setKeyInput('');
        return 'Reminders are on.';
      });
    } else {
      void run(async () => {
        await disableReminders();
        return null;
      });
    }
  }

  const footer = !supported
    ? "This browser can't show notifications. On iPhone, add the app to your Home Screen and open it from there (iOS 16.4 or later)."
    : (message ?? SCHEDULE);

  return (
    <ListSection header="Reminders" footer={footer}>
      <ListRow
        leading={
          <IconBadge $color={theme.colors.learn} $background={theme.colors.learnSoft}>
            <BookIcon size={18} />
          </IconBadge>
        }
        label="Daily lesson"
        subtitle={busy ? 'Working…' : undefined}
        control={
          <SegmentedControl
            ariaLabel="Daily lesson reminder"
            options={ON_OFF}
            value={config.enabled ? 'on' : 'off'}
            onChange={(value) => {
              if (!busy && supported) change(value);
            }}
          />
        }
      />
      {supported && !config.enabled && (
        <TextFieldRow
          label="Reminder key"
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={config.token ? 'Saved' : 'Paste your key'}
          value={keyInput}
          onChange={(event) => setKeyInput(event.target.value)}
        />
      )}
      {supported && config.enabled && (
        <ListRow
          label="Send a test notification"
          tone="accent"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const { sent, failed } = await sendTestReminder();
              if (sent > 0) return 'Sent. It should arrive in a few seconds.';
              return failed > 0
                ? 'The push service refused it. Turn reminders off and on again.'
                : 'No device is subscribed. Turn reminders off and on again.';
            })
          }
        />
      )}
    </ListSection>
  );
}
