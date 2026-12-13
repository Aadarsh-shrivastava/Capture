import {Ionicons} from '@expo/vector-icons';
import {useRouter} from 'expo-router';
import {ScrollView} from 'react-native';

import {ScreenShell} from '@/components/ScreenShell/ScreenShell';
import {getBehaviorLabel} from '@/domain/behaviorTypeConfig';
import {Mascot} from '@/mascot';
import {ListGroup, ListRow, TypeDot} from '@/ui/components/List';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';
import {typeColor} from '@/ui/itemTypeConfig';

import {useItemTypesStore} from './store';

/** Settings → Item types: every type with its behaviors; tap to edit, + to create. */
export function ItemTypesScreen() {
  const router = useRouter();
  const types = useItemTypesStore(state => state.types);

  return (
    <ScreenShell
      title="Item types"
      leading="back"
      right={
        <Pressable onPress={() => router.push('/settings/types/edit')} hitSlop={12} accessibilityLabel="New type">
          <Ionicons name="add" size={24} color={designTokens.textPrimary} />
        </Pressable>
      }>
      <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 40}}>
        <Mascot pose="thinking" width={96} style={{alignSelf: 'center'}} />
        <ListGroup inset={36}>
          {types.map(type => (
            <ListRow
              key={type.id}
              leading={<TypeDot color={typeColor(type.name)} />}
              title={type.name}
              subtitle={[...type.defaults, ...type.optional].map(getBehaviorLabel).join(' · ') || 'No behaviors'}
              trailing={type.isSystem ? 'Built-in' : undefined}
              chevron
              onPress={() => router.push({pathname: '/settings/types/edit', params: {id: String(type.id)}})}
            />
          ))}
        </ListGroup>
      </ScrollView>
    </ScreenShell>
  );
}
