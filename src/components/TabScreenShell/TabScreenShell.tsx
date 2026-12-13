import {Ionicons} from '@expo/vector-icons';
import type {ReactNode} from 'react';
import {Text, View} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {TABS, TabBar} from '@/components/TabBar/TabBar';
import {useThemeStore} from '@/store/themeStore';
import {RoundButton} from '@/ui/components/List';
import {designTokens, typeScale} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

type HeaderAction = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  badge?: number;
};

type TabScreenShellProps = {
  title: string;
  children: ReactNode;
  action?: HeaderAction;
  secondaryAction?: HeaderAction;
  /** Replaces the title text, e.g. the view picker. */
  titleNode?: ReactNode;
};

/** One compact header row: title, round action buttons; the floating tab bar on Today, Thoughts and Library. */
export function TabScreenShell({title, children, action, secondaryAction, titleNode}: TabScreenShellProps) {
  const {theme} = useThemeStore();
  const navigation = useNavigation();
  const route = useRoute();
  const isTab = TABS.some(t => t.name === route.name);
  const pushed = !isTab && navigation.canGoBack();
  // Inset from the provider, not SafeAreaView: that one measures after the first frame, so pushed screens jumped down.
  const insets = useSafeAreaInsets();
  const actions = [secondaryAction, action].filter((a): a is HeaderAction => Boolean(a));

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top}}>
      <View style={{flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: pushed ? 12 : 20, gap: 8}}>
        {pushed ? (
          <Pressable onPress={navigation.goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="chevron-back" size={24} color={designTokens.accent} />
          </Pressable>
        ) : null}
        <View style={{flex: 1}}>
          {titleNode ?? (
            <Text numberOfLines={1} accessibilityRole="header" style={{...typeScale.screenTitle, color: designTokens.textPrimary}}>
              {title}
            </Text>
          )}
        </View>
        {actions.map(a => (
          <RoundButton key={a.label} {...a} />
        ))}
      </View>
      <View style={{flex: 1}}>{children}</View>
      {isTab ? <TabBar /> : null}
    </View>
  );
}
