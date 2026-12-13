import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import moment from 'moment';

import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/components/ScreenShell/ScreenShell';
import { ListOptionsSheet } from '@/components/sheets/ListOptionsSheet';
import {
  filterTasks,
  sortForList,
  TASK_FILTER_OPTIONS,
  TASK_SORT_OPTIONS,
  type TaskFilter,
  type TaskSort,
  type TaskState,
} from '@/domain/itemListing';
import { taskHistoryRepository } from '@/repositories/taskHistoryRepository';
import { useDataVersionStore } from '@/store/dataVersionStore';
import { completeTask } from '@/taskActions';
import { formatDueDateLabel } from '@/ui/formatDateTime';
import { Pressable } from '@/ui/HapticPressable';
import { useItemsData } from '@/hooks/useItemsData';
import { Selectable } from '@/selection';
import { MascotMessage } from '@/mascot';
import { ListGroup, ListRow, RoundButton, TypeDot } from '@/ui/components/List';
import { SearchBar } from '@/ui/components/SearchBar';
import { typeHasBehavior } from '@/domain/behaviorTypeConfig';
import { getItemTypeConfig, typeColor } from '@/ui/itemTypeConfig';
import { designTokens } from '@/ui/designTokens';

/** 24pt task circle; filled with the accent once done. Tapping an open one completes it. */
function Check({ done, onPress }: { done: boolean; onPress?: () => void }) {
  const circle = (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        borderColor: done ? designTokens.accent : designTokens.textTertiary,
        backgroundColor: done ? designTokens.accent : 'transparent',
      }}>
      {done ? <Ionicons name="checkmark" size={14} color={designTokens.black} /> : null}
    </View>
  );
  if (!onPress) return circle;
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel="Complete">
      {circle}
    </Pressable>
  );
}

/** All / Open / Done. */
function Segmented<T extends string>({ options, value, onChange }: { options: { label: string; value: T }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', padding: 2, borderRadius: 10, backgroundColor: designTokens.chip }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            haptic="selection"
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? designTokens.surfaceRaised : 'transparent' }}>
            <Text style={{ fontSize: 15, fontWeight: '500', color: on ? designTokens.textPrimary : designTokens.textSecondary }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const { items, types, error, refresh } = useItemsData();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<TaskSort>('due');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sortOpen, setSortOpen] = useState(false);
  // null until loaded, so a task list renders once in its final order instead of reshuffling mid-slide.
  const [taskStates, setTaskStates] = useState<Map<number, TaskState> | null>(null);
  const version = useDataVersionStore((state) => state.version);
  const isTaskList = Boolean(params.type) && typeHasBehavior(params.type!, 'Doable');

  useEffect(() => {
    if (!isTaskList) return;
    taskHistoryRepository
      .findAll()
      .then((rows) => setTaskStates(new Map(rows.map((r) => [r.id, {dueAt: r.dueAt, status: r.status}]))))
      .catch(() => {});
  }, [isTaskList, version]);

  const activeType = useMemo(() => {
    if (!params.type || types.length === 0) return null;
    return types.find((t) => t.name === params.type) ?? null;
  }, [params.type, types]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    if (types.length === 0) return;
    if (!params.type || !activeType) {
      router.back();
    }
  }, [types.length, params.type, activeType, router]);

  const typeConfig = params.type ? getItemTypeConfig(params.type) : null;
  const ready = activeType !== null && (!isTaskList || taskStates !== null);

  const filteredItems = useMemo(() => {
    if (!activeType) return [];

    let result = items.filter((item) => item.typeId === activeType.id);

    if (search.trim()) {
      const query = search.trim().toLowerCase();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          (item.content?.toLowerCase().includes(query) ?? false),
      );
    }

    const states = taskStates ?? new Map<number, TaskState>();
    if (isTaskList) result = filterTasks(result, filter, states);
    return sortForList(result, isTaskList, sort, states);
  }, [items, activeType, search, sort, filter, taskStates, isTaskList]);

  const emptyMessage = search.trim()
    ? 'No matching items.'
    : `No ${(typeConfig?.plural ?? activeType?.name ?? 'items').toLowerCase()} yet.`;

  // Shell renders right away so the header slides in with the screen; the body fills in once data is loaded.
  return (
    <ScreenShell
      title={typeConfig?.plural ?? params.type ?? ''}
      leading="back"
      right={isTaskList ? <RoundButton icon="swap-vertical" label="Sort" onPress={() => setSortOpen(true)} /> : null}>
      {ready ? <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isTaskList ? (
          <View style={{ paddingHorizontal: 4, marginBottom: 12 }}>
            <Segmented options={TASK_FILTER_OPTIONS} value={filter} onChange={setFilter} />
          </View>
        ) : null}
        <SearchBar value={search} onChangeText={setSearch} style={{ marginBottom: 0 }} />

        {error ? (
          <Text style={{ color: designTokens.textSecondary, fontSize: 13, paddingHorizontal: 16, paddingTop: 12 }}>
            {error}
          </Text>
        ) : null}

        {filteredItems.length === 0 ? (
          <MascotMessage pose="curious" message={emptyMessage} />
        ) : (
          <View style={{ marginTop: 24 }}>
            <ListGroup inset={isTaskList ? 52 : 36}>
              {filteredItems.map((item) => (
                <Selectable key={item.id} item={item} onOpen={() => router.push(`/item/${item.id}`)}>
                  {(select) => {
                    const task = isTaskList ? taskStates?.get(item.id) : undefined;
                    const done = task?.status === 'completed';
                    const overdue = !done && Boolean(task?.dueAt) && moment(task!.dueAt).isBefore(moment(), 'day');
                    const due = done ? 'Done' : task?.dueAt ? formatDueDateLabel(task.dueAt) : null;
                    return (
                      <ListRow
                        title={item.title}
                        done={done}
                        leading={
                          isTaskList ? (
                            <Check
                              done={done}
                              onPress={done ? undefined : () => completeTask(item.id, item.title).catch((err) => Alert.alert('Unable to update task', err instanceof Error ? err.message : 'Try again'))}
                            />
                          ) : (
                            <TypeDot color={typeColor(item.typeName)} />
                          )
                        }
                        trailing={
                          isTaskList ? (
                            due ? <Text style={{ color: overdue ? designTokens.accent : designTokens.textTertiary, fontSize: 15 }}>{due}</Text> : null
                          ) : (
                            moment(item.createdAt).format('MMM D')
                          )
                        }
                        {...select}
                      />
                    );
                  }}
                </Selectable>
              ))}
            </ListGroup>
          </View>
        )}
      </ScrollView> : null}

      <ListOptionsSheet
        visible={sortOpen}
        onClose={() => setSortOpen(false)}
        sortOptions={TASK_SORT_OPTIONS}
        sort={sort}
        onSort={setSort}
      />
    </ScreenShell>
  );
}
