import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Pressable } from '@/ui/HapticPressable';
import { designTokens, typeScale } from '@/ui/designTokens';

type ScreenHeaderProps = {
  title: string;
  right?: ReactNode;
  leading?: 'back' | 'none' | ReactNode;
  onBack?: () => void;
};

/** Pushed screens: back chevron, small centered title and actions on one 44pt row. */
export function ScreenHeader({ title, right, leading = 'back', onBack }: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 12 }}>
      <View style={{ minWidth: 64, alignItems: 'flex-start' }}>
        {leading === 'back' ? (
          <Pressable onPress={onBack ?? (() => router.back())} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="chevron-back" size={24} color={designTokens.accent} />
          </Pressable>
        ) : leading === 'none' ? null : (
          leading
        )}
      </View>
      <Text numberOfLines={1} accessibilityRole="header" style={{ flex: 1, textAlign: 'center', ...typeScale.screenTitle, color: designTokens.textPrimary }}>
        {title}
      </Text>
      <View style={{ minWidth: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}>{right ?? null}</View>
    </View>
  );
}
