import {Ionicons} from '@expo/vector-icons';
import {CommonActions, useNavigation, useRoute} from '@react-navigation/native';
import {Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

export const TABS = [
  {name: 'Focus', label: 'Today', icon: 'sunny-outline'},
  {name: 'Thoughts', label: 'Thoughts', icon: 'chatbubble-outline'},
  {name: 'Library', label: 'Library', icon: 'grid-outline'},
] as const;

export const TAB_BAR_HEIGHT = 64;

/** Distance from the screen bottom to the tab bar's bottom edge. */
export function useTabBarBottom() {
  return Math.max(useSafeAreaInsets().bottom - 8, 16);
}

/** Space a tab screen's scroll content leaves free under it: tab bar, capture bar and a gap. */
export function useTabContentInset() {
  return useTabBarBottom() + TAB_BAR_HEIGHT + 12 + 56 + 24;
}

/** Floating capsule: Today, Thoughts, Library. Switching resets the stack so each tab is a root. */
export function TabBar() {
  const navigation = useNavigation();
  const route = useRoute();
  const bottom = useTabBarBottom();

  return (
    <View
      accessibilityRole="tabbar"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom,
        height: TAB_BAR_HEIGHT,
        borderRadius: TAB_BAR_HEIGHT / 2,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        backgroundColor: designTokens.sheet,
        borderWidth: 1,
        borderColor: designTokens.surfaceBorder,
        boxShadow: designTokens.heroShadow,
      }}>
      {TABS.map(tab => {
        const on = tab.name === route.name;
        return (
          <Pressable
            key={tab.name}
            haptic="selection"
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            onPress={() => !on && navigation.dispatch(CommonActions.reset({index: 0, routes: [{name: tab.name}]}))}
            style={{flex: 1, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? designTokens.chip : 'transparent'}}>
            <Ionicons name={tab.icon} size={22} color={on ? designTokens.textPrimary : designTokens.textTertiary} />
            <Text style={{fontSize: 10, fontWeight: '500', color: on ? designTokens.textPrimary : designTokens.textTertiary}}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
