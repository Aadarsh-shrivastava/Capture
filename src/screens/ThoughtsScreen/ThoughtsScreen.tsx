import moment from 'moment';
import {useFocusEffect, useRouter} from 'expo-router';
import {useCallback, useMemo, useState} from 'react';
import {ScrollView, Text, View} from 'react-native';

import {CaptureBar} from '@/capture/CaptureBar';
import {usePendingCaptures} from '@/capture/usePendingCaptures';
import {useTabContentInset} from '@/components/TabBar/TabBar';
import {TabScreenShell} from '@/components/TabScreenShell/TabScreenShell';
import {useItemsData} from '@/hooks/useItemsData';
import {useLlamaStore} from '@/hooks/useLlamaModel';
import {Mascot} from '@/mascot';
import {useModelStore} from '@/model';
import {useComingBackIds} from '@/resurface';
import {Selectable} from '@/selection';
import {ListGroup, ListRow, TypeDot} from '@/ui/components/List';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';
import {allTypeNames, getItemTypeConfig, typeColor} from '@/ui/itemTypeConfig';

import {groupByDay} from './thoughts';

/** Dashed 8pt circle: a capture not sorted into a type yet. */
function UnsureDot() {
  return <View style={{width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: designTokens.textTertiary}} />;
}

function FilterChip({label, color, on, onPress}: {label: string; color?: string; on: boolean; onPress: () => void}) {
  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityState={{selected: on}}
      style={{
        height: 36,
        paddingHorizontal: 16,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: on ? designTokens.textPrimary : designTokens.card,
        borderWidth: 1,
        borderColor: on ? designTokens.textPrimary : designTokens.surfaceBorder,
      }}>
      {color ? <TypeDot color={color} /> : null}
      <Text style={{fontSize: 15, fontWeight: '500', color: on ? designTokens.black : designTokens.textSecondary}}>{label}</Text>
    </Pressable>
  );
}

/** Everything you've said, newest first by day, each marked with what it became. Focus is the main screen. */
export function ThoughtsScreen() {
  const router = useRouter();
  const bottomInset = useTabContentInset();
  const {items, types, error, refresh} = useItemsData();
  const pending = usePendingCaptures();
  const comingBack = useComingBackIds();
  const loadFailed = useLlamaStore(s => s.loadFailed);
  const removeModel = useModelStore(s => s.remove);
  // null = All.
  const [filter, setFilter] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const typeNames = useMemo(() => {
    const known = types.map(t => t.name);
    return allTypeNames().filter(name => known.includes(name));
  }, [types]);

  const shownPending = filter ? [] : pending;
  const days = useMemo(() => {
    const groups = groupByDay(filter ? items.filter(i => i.typeName === filter) : items);
    // Captures still being sorted were said today.
    if (shownPending.length && groups[0]?.heading !== 'Today') groups.unshift({heading: 'Today', items: []});
    return groups;
  }, [items, filter, shownPending.length]);

  return (
    <TabScreenShell title="Thoughts" action={{icon: 'search', label: 'Search', onPress: () => router.push('/search')}}>
      <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingBottom: bottomInset}} showsVerticalScrollIndicator={false}>
        {items.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{marginHorizontal: -16}}
            contentContainerStyle={{gap: 8, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4}}>
            <FilterChip label="All" on={filter === null} onPress={() => setFilter(null)} />
            {typeNames.map(name => (
              <FilterChip key={name} label={getItemTypeConfig(name).plural} color={typeColor(name)} on={filter === name} onPress={() => setFilter(name)} />
            ))}
          </ScrollView>
        ) : null}

        {error ? <Text style={{color: designTokens.textSecondary, fontSize: 13, paddingHorizontal: 16, paddingTop: 12}}>{error}</Text> : null}

        {loadFailed && shownPending.length > 0 ? (
          <Pressable onPress={() => removeModel().catch(() => {})} accessibilityRole="button" style={{paddingHorizontal: 16, paddingTop: 16}}>
            <Text style={{color: designTokens.textSecondary, fontSize: 13, lineHeight: 18}}>
              The AI couldn't start; your thoughts are safe. <Text style={{color: designTokens.textPrimary, fontWeight: '600'}}>Re-download</Text>
            </Text>
          </Pressable>
        ) : null}

        {items.length === 0 && pending.length === 0 ? (
          <View style={{alignItems: 'center', paddingVertical: 64, gap: 8}}>
            <Mascot pose="thinking" width={130} />
            <Text style={{color: designTokens.textSecondary, fontSize: 16, fontWeight: '500'}}>Nothing yet</Text>
            <Text style={{color: designTokens.textTertiary, fontSize: 14, textAlign: 'center'}}>Everything you say lands here; anything to do also shows in Focus.</Text>
          </View>
        ) : filter && days.length === 0 ? (
          <Text style={{color: designTokens.textTertiary, fontSize: 15, textAlign: 'center', paddingVertical: 48}}>No {getItemTypeConfig(filter).plural.toLowerCase()} yet.</Text>
        ) : null}

        {days.map((day, index) => (
          <ListGroup key={day.heading} label={day.heading} inset={36}>
            {/* Said, not sorted yet. */}
            {index === 0 ? shownPending.map(p => <ListRow key={`p${p.id}`} title={p.text} leading={<UnsureDot />} trailing="Sorting" />) : null}
            {day.items.map(item => (
              <Selectable key={item.id} item={item} onOpen={() => router.push(`/item/${item.id}`)}>
                {select => (
                  <ListRow
                    title={item.title}
                    leading={item.unsure ? <UnsureDot /> : <TypeDot color={typeColor(item.typeName)} />}
                    subtitle={comingBack.has(item.id) ? 'Comes back' : undefined}
                    trailing={item.unsure ? 'To sort' : moment(item.createdAt).format('h:mm A')}
                    {...select}
                  />
                )}
              </Selectable>
            ))}
          </ListGroup>
        ))}
      </ScrollView>
      <CaptureBar />
    </TabScreenShell>
  );
}
