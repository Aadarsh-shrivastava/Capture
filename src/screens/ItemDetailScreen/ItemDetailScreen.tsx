import { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { Pressable } from '@/ui/HapticPressable';
import { itemApi } from '@/api/itemApi';
import { OptionsSheet } from '@/components/sheets/OptionsSheet';
import { ChecklistView, parseNumbers } from '@/behaviors';
import { isItemMascot, ItemMascot, Mascot } from '@/mascot';
import { isRepeatUnit, repeatLabel } from '@/recurrence';
import { completeTask, deleteItem, setTaskStatus } from '@/taskActions';
import { ScreenShell } from '@/components/ScreenShell/ScreenShell';
import type { ItemFull } from '@/models/behaviorData';
import { groupApi } from '@/api/groupApi';
import { GROUPS_ENABLED } from '@/groups';
import type { Group } from '@/models/group';
import { ListGroup, ListRow, TypeDot } from '@/ui/components/List';
import { PrimaryButton, SecondaryButton } from '@/ui/components/Primitives';
import { designTokens, formatRelativeDay, typeScale } from '@/ui/designTokens';
import { getBodyFieldLabel, getItemTypeConfig, typeColor } from '@/ui/itemTypeConfig';
import { formatDateTimeForDisplay } from '@/ui/formatDateTime';
import { priorityFromImportance, priorityLabel, URGENT_THRESHOLD } from '@/services/itemDetailService';
import { useDataVersionStore } from '@/store/dataVersionStore';
import { useThemeStore } from '@/store/themeStore';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pillStyle = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 6,
  height: 28,
  paddingHorizontal: 12,
  borderRadius: 14,
};

export function ItemDetailScreen() {
  const { theme } = useThemeStore();
  const { spacing } = theme;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const itemId = Number(params.id);

  const [item, setItem] = useState<ItemFull | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);

  const loadItem = useCallback(async () => {
    if (Number.isNaN(itemId)) {
      setError('Invalid item');
      return;
    }

    try {
      setError(null);
      const full = await itemApi.getItemFull(itemId);
      setItem(full);
      if (GROUPS_ENABLED) setGroups(await groupApi.getGroups());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load item');
    }
  }, [itemId]);

  useFocusEffect(
    useCallback(() => {
      loadItem();
    }, [loadItem])
  );

  // Reload after in-place edits (ticking a step, completing).
  const version = useDataVersionStore((state) => state.version);
  useEffect(() => {
    if (version > 0) loadItem();
  }, [version, loadItem]);

  async function remove() {
    if (!item) return;
    try {
      await deleteItem(item.id, item.title);
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete');
    }
  }

  if (!item) {
    return (
      <ScreenShell title="Item" leading="back">
        <View style={{ padding: spacing.marginMobile }}>
          <Text style={{ color: designTokens.textSecondary }}>{error ?? 'Loading…'}</Text>
        </View>
      </ScreenShell>
    );
  }

  const visitable = item.behaviorData.Visitable;
  const doable = item.behaviorData.Doable;
  const dueAt = doable?.due_at?.trim();
  const repeatUnit = item.behaviorData.Repeatable?.interval_unit;
  const repeatDays = parseNumbers(item.behaviorData.Repeatable?.days);

  async function complete() {
    if (!item) return;
    setCompleting(true);
    try {
      await completeTask(item.id, item.title);
      await loadItem();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete');
    } finally {
      setCompleting(false);
    }
  }

  // Priority/urgency only mean something for doable items.
  const priority = doable ? priorityFromImportance(item.importance) : 'none';
  const meta = [
    priority !== 'none' ? `${priorityLabel(priority)} priority` : '',
    doable && (item.urgency ?? 0) >= URGENT_THRESHOLD ? 'Urgent' : '',
  ].filter(Boolean);

  const color = typeColor(item.typeName);
  const completed = doable?.status === 'completed';
  const repeatText = isRepeatUnit(repeatUnit)
    ? repeatDays.length
      ? repeatDays.map((d) => WEEKDAY_NAMES[d]).join(', ')
      : repeatLabel(repeatUnit)
    : 'Never';
  const groupName = groups.find((g) => item.groupIds.includes(g.id))?.name ?? 'None';
  const edit = () => router.push(`/create-item?id=${item.id}`);
  const pills = [
    dueAt ? formatDateTimeForDisplay(dueAt) : '',
    completed ? 'Completed' : '',
    ...meta,
  ].filter(Boolean);

  return (
    <ScreenShell
      title=""
      leading="back"
      right={
        <Pressable onPress={() => setMenuOpen(true)} hitSlop={12} accessibilityLabel="More options">
          <Ionicons name="ellipsis-horizontal" size={22} color={designTokens.textPrimary} />
        </Pressable>
      }
    >
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {/* Title lives here, not in the header, so long titles wrap instead of truncating next to the mascot. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 4 }}>
          {isItemMascot(item.mascot) ? <ItemMascot mascot={item.mascot} size={44} /> : null}
          <Text accessibilityRole="header" style={{ flex: 1, ...typeScale.itemTitle, lineHeight: 26, color: designTokens.textPrimary }}>
            {item.title}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, paddingTop: 12 }}>
          <View style={[pillStyle, { backgroundColor: `${color}24` }]}>
            <TypeDot color={color} />
            <Text style={{ color, fontSize: 14, fontWeight: '500' }}>{getItemTypeConfig(item.typeName).label}</Text>
          </View>
          {pills.map((label) => (
            <View key={label} style={[pillStyle, { backgroundColor: designTokens.chip }]}>
              <Text style={{ color: designTokens.textPrimary, fontSize: 14, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={{ color: designTokens.textTertiary, fontSize: 13, paddingHorizontal: 20, paddingTop: 12 }}>
          {formatRelativeDay(item.createdAt)}
        </Text>

        {completed ? <Mascot pose="wink" width={110} style={{ alignSelf: 'center', marginTop: 16 }} /> : null}

        {item.content ? (
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 24,
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 16,
              backgroundColor: designTokens.card,
              borderWidth: 1,
              borderColor: designTokens.surfaceBorder,
            }}
          >
            <Text style={{ color: designTokens.textTertiary, fontSize: 13, marginBottom: 8 }}>{getBodyFieldLabel(item.typeName)}</Text>
            <Text style={{ color: designTokens.textSecondary, fontSize: 15, lineHeight: 24 }}>{item.content}</Text>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          <ChecklistView itemId={item.id} data={item.behaviorData.Divisible} />
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          <ListGroup>
            {visitable?.url ? (
              <ListRow
                title={visitable.url}
                leading={<Ionicons name="link-outline" size={18} color={designTokens.textSecondary} />}
                onPress={() => Linking.openURL(visitable.url)}
              />
            ) : null}
            {doable ? <ListRow title="Repeat" trailing={repeatText} chevron onPress={edit} /> : null}
            {GROUPS_ENABLED ? <ListRow title="Group" trailing={groupName} chevron onPress={edit} /> : null}
            <ListRow
              title="Tags"
              trailing={item.tagNames.length ? item.tagNames.map((tag) => `#${tag}`).join(' ') : 'None'}
              chevron
              onPress={edit}
            />
          </ListGroup>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 24 }}>
          {doable && !completed ? (
            <PrimaryButton label="Done" loading={completing} onPress={complete} style={{ flex: 1 }} />
          ) : null}
          <SecondaryButton label="Edit" onPress={edit} style={{ flex: 1 }} />
        </View>

        {error ? (
          <Text style={{ color: '#ff8a80', fontSize: 13, paddingHorizontal: 20, marginTop: 12 }}>{error}</Text>
        ) : null}
      </ScrollView>

      <OptionsSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={item.title}
        value={null}
        options={[
          { label: 'Edit', value: 'edit', icon: 'create-outline' },
          ...(doable?.status === 'completed'
            ? [{ label: 'Mark as not done', value: 'reopen', icon: 'arrow-undo-outline' as const }]
            : []),
          { label: 'Delete', value: 'delete', icon: 'trash-outline' },
        ]}
        onSelect={(value) => {
          if (value === 'edit') edit();
          if (value === 'reopen') setTaskStatus(item.id, 'pending').catch(() => {});
          if (value === 'delete') remove();
        }}
      />
    </ScreenShell>
  );
}
