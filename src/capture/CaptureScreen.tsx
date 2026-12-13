import {useNavigation} from '@react-navigation/native';
import {Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {designTokens, typeScale} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

import {Composer} from './Composer';

/** The Capture sheet: type or speak, send, and it closes. Sorting happens in the background. */
export function CaptureScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  return (
    <View style={{flex: 1, backgroundColor: designTokens.black}}>
      <View style={{flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 16}}>
        <Pressable onPress={navigation.goBack} hitSlop={12} accessibilityRole="button" style={{minWidth: 64}}>
          <Text style={{color: designTokens.textSecondary, fontSize: 15}}>Cancel</Text>
        </Pressable>
        <Text style={{flex: 1, textAlign: 'center', ...typeScale.screenTitle, color: designTokens.textPrimary}}>Capture</Text>
        <View style={{minWidth: 64}} />
      </View>
      <Text style={{color: designTokens.textTertiary, fontSize: 13, textAlign: 'center', marginTop: 8}}>Type or speak, Capture sorts it</Text>
      <Composer floating inset={insets.bottom + 16} onSent={navigation.goBack} />
    </View>
  );
}
