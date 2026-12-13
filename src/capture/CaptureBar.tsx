import {Ionicons} from '@expo/vector-icons';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {useEffect} from 'react';
import {Text} from 'react-native';

import {TAB_BAR_HEIGHT, useTabBarBottom} from '@/components/TabBar/TabBar';
import {useCaptureStore} from '@/store/captureStore';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

/** The capsule above the tab bar: tap to type, mic to speak. Both open the Capture sheet, which holds the Composer. */
export function CaptureBar() {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const bottom = useTabBarBottom() + TAB_BAR_HEIGHT + 12;
  const request = useCaptureStore(s => s.request);
  const {openTextCapture, openVoiceCapture} = useCaptureStore.getState();

  // Asked from elsewhere (widget, Siri, long-press): open the sheet and leave the request for its Composer.
  useEffect(() => {
    if (request && focused) navigation.navigate('Capture' as never);
  }, [request, focused, navigation]);

  return (
    <Pressable
      onPress={() => openTextCapture()}
      accessibilityRole="button"
      accessibilityLabel="Capture a thought"
      style={{position: 'absolute', left: 16, right: 16, bottom, height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 6, backgroundColor: designTokens.sheet, borderWidth: 1, borderColor: designTokens.surfaceBorder, boxShadow: designTokens.heroShadow}}>
      <Text style={{flex: 1, color: designTokens.textTertiary, fontSize: 15}}>Capture a thought</Text>
      <Pressable
        onPress={openVoiceCapture}
        accessibilityRole="button"
        accessibilityLabel="Speak a thought"
        style={{width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.accent}}>
        <Ionicons name="mic" size={20} color={designTokens.black} />
      </Pressable>
    </Pressable>
  );
}
