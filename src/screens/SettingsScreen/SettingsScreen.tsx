import { useState } from 'react';
import { Alert, Platform, ScrollView, Switch } from 'react-native';
import { useRouter } from 'expo-router';

import { ScreenShell } from '@/components/ScreenShell/ScreenShell';
import { OptionsSheet } from '@/components/sheets/OptionsSheet';
import { ModelRow } from '@/model';
import { setCaptureNotificationEnabled, useCaptureNotificationSetting, useReminderSettings } from '@/notifications';
import { POSTPONE_OPTIONS, usePostponeSettings } from '@/taskActions';
import { ListGroup, ListRow } from '@/ui/components/List';
import { getVaultConfig } from '@/vault';

const hoursLabel = (h: number) => `${h} hour${h === 1 ? '' : 's'}`;

/** Grouped settings; options open a bottom sheet. */
export function SettingsScreen() {
  const router = useRouter();
  const reminders = useReminderSettings();
  const postpone = usePostponeSettings();
  const captureNotification = useCaptureNotificationSetting();
  const vault = getVaultConfig();
  const [postponeOpen, setPostponeOpen] = useState(false);

  return (
    <ScreenShell title="Settings" leading="back">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <ListGroup label="Sorting" footer="Sorting happens on this phone">
          <ListRow title="Item types" onPress={() => router.push('/settings/types')} />
          <ModelRow />
        </ListGroup>

        <ListGroup label="Reminders">
          <ListRow
            title="Task reminders"
            subtitle="Before timed tasks, plus an 8 AM summary"
            trailing={<Switch value={reminders.enabled} onValueChange={reminders.setEnabled} />}
          />
          <ListRow
            title={Platform.OS === 'ios' ? 'Dynamic Island' : 'Capture notification'}
            subtitle={Platform.OS === 'ios' ? 'Current task and capture on the lock screen' : 'Type or Talk from the shade and lock screen'}
            trailing={
              <Switch
                value={captureNotification.enabled}
                onValueChange={async v => {
                  if (!(await setCaptureNotificationEnabled(v))) {
                    Alert.alert('Notifications are off', 'Allow notifications for Capture in system settings.');
                  }
                }}
              />
            }
          />
          <ListRow title="Later pushes a task by" trailing={hoursLabel(postpone.hours)} chevron onPress={() => setPostponeOpen(true)} />
        </ListGroup>

        <ListGroup label="Appearance">
          <ListRow title="Appearance" onPress={() => router.push('/settings/appearance')} />
        </ListGroup>

        <ListGroup label="About">
          {vault ? (
            <ListRow title="Vault" subtitle={vault.location === 'files' ? 'In the Files app' : 'Private to the app'} trailing={vault.name} />
          ) : null}
          <ListRow title="Version" trailing="0.0.1" />
        </ListGroup>
      </ScrollView>

      <OptionsSheet
        visible={postponeOpen}
        onClose={() => setPostponeOpen(false)}
        title="Later pushes a task by"
        value={String(postpone.hours)}
        options={POSTPONE_OPTIONS.map((h) => ({ label: hoursLabel(h), value: String(h) }))}
        onSelect={(v) => postpone.setHours(Number(v))}
      />
    </ScreenShell>
  );
}
