import {useFocusEffect, useRouter} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import {Text, View} from 'react-native';

import type {GroupWithCount} from '@/models/group';
import {useDataVersionStore} from '@/store/dataVersionStore';
import {designTokens} from '@/ui/designTokens';
import {ListGroup, ListRow} from '@/ui/components/List';
import {Pressable} from '@/ui/HapticPressable';

import {EditGroupSheet} from './EditGroupSheet';
import {groupsService} from './service';

/** "Groups" section for the Library: a row per group, with See all and New links. */
export function LibraryGroups() {
  const router = useRouter();
  const [groups, setGroups] = useState<GroupWithCount[]>([]);
  const version = useDataVersionStore(state => state.version);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    groupsService.getActiveGroups().then(setGroups).catch(() => setGroups([]));
  }, []);
  useFocusEffect(load);
  useEffect(load, [load, version]);

  return (
    <View>
      <ListGroup
        label="Groups"
        inset={60}
        labelAction={
          <View style={{flexDirection: 'row', gap: 16}}>
            <Pressable onPress={() => router.push('/groups')} hitSlop={10} accessibilityRole="button">
              <Text style={{color: designTokens.textSecondary, fontSize: 15}}>See all</Text>
            </Pressable>
            <Pressable onPress={() => setCreating(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="New group">
              <Text style={{color: designTokens.accent, fontSize: 15, fontWeight: '500'}}>New</Text>
            </Pressable>
          </View>
        }>
        {groups.map(group => (
          <ListRow
            key={group.id}
            title={group.name}
            leading={
              <View style={{width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.chip}}>
                <Text style={{color: designTokens.textSecondary, fontSize: 14, fontWeight: '500'}}>{group.name.charAt(0).toUpperCase()}</Text>
              </View>
            }
            trailing={group.itemCount ? String(group.itemCount) : ''}
            chevron
            onPress={() => router.push(`/group/${group.id}`)}
          />
        ))}
      </ListGroup>
      <EditGroupSheet
        visible={creating}
        onClose={() => setCreating(false)}
        title="New group"
        name=""
        description=""
        onSave={async (name, description) => {
          const group = await groupsService.createGroup(name, description);
          router.push(`/group/${group.id}`);
        }}
      />
    </View>
  );
}
