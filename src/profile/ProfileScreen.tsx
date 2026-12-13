import {Ionicons} from '@expo/vector-icons';
import moment from 'moment';
import {useEffect, useState} from 'react';
import {useRouter} from 'expo-router';
import {ScrollView, Text, View} from 'react-native';

import {itemApi} from '@/api/itemApi';
import {ScreenShell} from '@/components/ScreenShell/ScreenShell';
import {OptionsSheet} from '@/components/sheets/OptionsSheet';
import {taskHistoryRepository} from '@/repositories/taskHistoryRepository';
import {useDataVersionStore} from '@/store/dataVersionStore';
import {ListGroup, ListRow, TypeDot} from '@/ui/components/List';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';
import {getItemTypeConfig, typeColor} from '@/ui/itemTypeConfig';
import {getVaultConfig} from '@/vault';

import {EditProfileSheet} from './EditProfileSheet';
import {Avatar} from './Avatar';
import {useProfileStore} from './store';

type Stats = {done: number; week: number; total: number; since: string | null; mix: {type: string; count: number}[]};

function Stat({label, value}: {label: string; value: number}) {
  return (
    <View style={{flex: 1, backgroundColor: designTokens.card, borderWidth: 1, borderColor: designTokens.surfaceBorder, borderRadius: 16, padding: 16, gap: 4}}>
      <Text style={{color: designTokens.textPrimary, fontSize: 20, lineHeight: 24, fontWeight: '500', fontVariant: ['tabular-nums']}}>{value}</Text>
      <Text style={{color: designTokens.textSecondary, fontSize: 13, lineHeight: 18}}>{label}</Text>
    </View>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const profile = useProfileStore();
  const version = useDataVersionStore(state => state.version);
  const vault = getVaultConfig();
  const [sheet, setSheet] = useState<'menu' | 'edit' | null>(null);
  const [stats, setStats] = useState<Stats>({done: 0, week: 0, total: 0, since: null, mix: []});

  useEffect(() => {
    Promise.all([itemApi.getItems(), taskHistoryRepository.findAll()])
      .then(([items, tasks]) => {
        const weekAgo = moment().subtract(7, 'days');
        const counts = new Map<string, number>();
        items.forEach(i => counts.set(i.typeName, (counts.get(i.typeName) ?? 0) + 1));
        const first = items.reduce<string | null>((min, i) => (!min || i.createdAt < min ? i.createdAt : min), null);
        setStats({
          done: tasks.filter(t => t.status === 'completed').length,
          week: items.filter(i => moment(i.createdAt).isAfter(weekAgo)).length,
          total: items.length,
          since: first ? moment(first).format('MMM YYYY') : null,
          mix: [...counts].map(([type, count]) => ({type, count})).sort((a, b) => b.count - a.count),
        });
      })
      .catch(() => {});
  }, [version]);

  return (
    <ScreenShell
      title="Profile"
      leading="back"
      right={
        <Pressable onPress={() => setSheet('menu')} hitSlop={12} accessibilityLabel="Profile options">
          <Ionicons name="ellipsis-horizontal" size={22} color={designTokens.textPrimary} />
        </Pressable>
      }>
      <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 40}}>
        <Pressable onPress={() => setSheet('edit')} style={{alignItems: 'center', paddingTop: 32, paddingBottom: 8, paddingHorizontal: 4}}>
          <Avatar size={88} />
          <Text style={{marginTop: 16, color: profile.name ? designTokens.textPrimary : designTokens.textTertiary, fontSize: 20, lineHeight: 26, fontWeight: '600'}}>
            {profile.name || 'Add your name'}
          </Text>
          {stats.since ? <Text style={{marginTop: 4, color: designTokens.textSecondary, fontSize: 15}}>Capturing since {stats.since}</Text> : null}
        </Pressable>

        <View style={{flexDirection: 'row', gap: 8, marginTop: 24}}>
          <Stat label="Thoughts" value={stats.total} />
          <Stat label="This week" value={stats.week} />
          <Stat label="Tasks done" value={stats.done} />
        </View>

        {stats.mix.length ? (
          <View>
            <Text style={{color: designTokens.textSecondary, fontSize: 13, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8}}>What you capture</Text>
            <View
              accessibilityLabel={stats.mix.map(m => `${getItemTypeConfig(m.type).plural} ${m.count}`).join(', ')}
              style={{flexDirection: 'row', height: 8, gap: 2, borderRadius: 4, overflow: 'hidden'}}>
              {stats.mix.map(m => (
                <View key={m.type} style={{flex: m.count, backgroundColor: typeColor(m.type)}} />
              ))}
            </View>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8, paddingTop: 12}}>
              {stats.mix.map(m => (
                <View key={m.type} style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <TypeDot color={typeColor(m.type)} />
                  <Text style={{color: designTokens.textSecondary, fontSize: 13, fontVariant: ['tabular-nums']}}>
                    {getItemTypeConfig(m.type).plural} {m.count}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <ListGroup label="Account">
          <ListRow title="Settings" onPress={() => router.push('/settings')} />
          {vault ? <ListRow title="Stored" trailing={vault.location === 'files' ? 'In the Files app' : 'On this phone'} /> : null}
        </ListGroup>
      </ScrollView>

      <OptionsSheet
        visible={sheet === 'menu'}
        onClose={() => setSheet(null)}
        title="Profile"
        value={null}
        options={[{label: 'Edit profile', value: 'edit', icon: 'create-outline'}]}
        onSelect={() => setTimeout(() => setSheet('edit'), 300)} // after the menu sheet closes
      />
      <EditProfileSheet visible={sheet === 'edit'} onClose={() => setSheet(null)} />
    </ScreenShell>
  );
}
