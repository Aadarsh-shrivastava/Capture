import {useCallback, useMemo} from 'react';
import {ScrollView, Text, useWindowDimensions, View} from 'react-native';
import {useFocusEffect, useRouter} from 'expo-router';

import {CaptureBar} from '@/capture/CaptureBar';
import {useTabContentInset} from '@/components/TabBar/TabBar';
import {TabScreenShell} from '@/components/TabScreenShell/TabScreenShell';
import {GROUPS_ENABLED, LibraryGroups} from '@/groups';
import {useItemsData} from '@/hooks/useItemsData';
import {TypeTile} from '@/ui/components/ItemCard';
import {designTokens} from '@/ui/designTokens';
import {allTypeNames} from '@/ui/itemTypeConfig';

const COLUMNS = 2;
const GRID_GAP = 12;
const SCREEN_PADDING = 16;

export function ItemsScreen() {
  const router = useRouter();
  const {width} = useWindowDimensions();
  const bottomInset = useTabContentInset();
  const {items, types, error, refresh} = useItemsData();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const availableTypes = useMemo(() => {
    const known = types.map((type) => type.name);
    return allTypeNames().filter((name) => known.includes(name));
  }, [types]);

  const cellWidth = (width - SCREEN_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

  return (
    <TabScreenShell
      title="Library"
      action={{icon: 'search', label: 'Search library', onPress: () => router.push('/search')}}>
      <ScrollView
        contentContainerStyle={{paddingHorizontal: SCREEN_PADDING, paddingTop: 20, paddingBottom: bottomInset}}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {error ? (
          <Text style={{color: designTokens.textSecondary, fontSize: 13, marginBottom: 12}}>
            {error}
          </Text>
        ) : null}

        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP}}>
          {availableTypes.map((typeName) => (
            <View key={typeName} style={{width: cellWidth}}>
              <TypeTile
                typeName={typeName}
                count={items.filter((item) => item.typeName === typeName).length}
                onPress={() =>
                  router.push({pathname: '/library/list', params: {type: typeName}})
                }
              />
            </View>
          ))}
        </View>

        {GROUPS_ENABLED ? <LibraryGroups /> : null}
      </ScrollView>
      <CaptureBar />
    </TabScreenShell>
  );
}
