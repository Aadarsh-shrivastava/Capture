import {Ionicons} from '@expo/vector-icons';
import {useIsFocused} from '@react-navigation/native';
import {useEffect, useMemo, useRef, useState} from 'react';
import {Alert, Animated, Easing, Platform, Text, TextInput, View} from 'react-native';
import {TAB_BAR_HEIGHT, useTabBarBottom} from '@/components/TabBar/TabBar';

import {useKeyboardHeight} from '@/hooks/useKeyboardHeight';
import {useSpeechCapture} from '@/hooks/useSpeechCapture';
import {useCaptureStore} from '@/store/captureStore';
import {showNote} from '@/undo';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

import {previewHints} from './hints';
import {enqueue} from './queue';

/** This long with no new words after you've said something = done listening; the words wait in the box to be sent. */
const SILENCE_MS = 2500;

type Props = {
  /** Called after a thought is sent (e.g. show the Thoughts stream, where its bubble appears). */
  onSent?: () => void;
  /** A capsule floating just above the tab bar (or the keyboard), instead of sitting inline. */
  floating?: boolean;
  /** Floating: distance from the bottom while the keyboard is down (default: just above the tab bar). */
  inset?: number;
};

/**
 * The only way in: type or speak right here. Sending drops the words into the capture queue, and they appear as a
 * bubble in the Thoughts stream that sorts itself — no capture screens. Widgets, Siri links and pull-to-capture point
 * here through the capture store.
 */
export function Composer({onSent, floating = false, inset}: Props) {
  const tabBarBottom = useTabBarBottom();
  const keyboard = useKeyboardHeight();
  const input = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [groupName, setGroupName] = useState<string | undefined>();
  const speech = useSpeechCapture();
  const finishing = useRef(false);
  // Focus and Thoughts each have a Composer and both stay mounted: only the one on screen takes a request.
  const focused = useIsFocused();
  const request = useCaptureStore(s => s.request);
  const clearRequest = useCaptureStore(s => s.clearRequest);
  // What it will become, read from your words as you type (or speak).
  const hints = useMemo(() => previewHints(speech.isListening ? speech.displayText : text), [text, speech.isListening, speech.displayText]);
  // The sent text lifting off the bar and fading upward: where it went is in the "Added to…" note that follows.
  const [flying, setFlying] = useState<string | null>(null);
  const fly = useRef(new Animated.Value(0)).current;

  function flyAway(thought: string) {
    setFlying(thought);
    fly.setValue(0);
    Animated.timing(fly, {toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true}).start(() => setFlying(null));
  }

  async function send(raw: string) {
    const thought = raw.trim();
    if (!thought) return;
    flyAway(thought);
    setText('');
    setGroupName(undefined);
    try {
      // Stored whole; the queue splits it into thoughts and sorts each one in the background.
      await enqueue([thought], groupName, true);
      // The receipt ("Added to Focus: …") replaces this once it's sorted.
      showNote('Sorting your thought…', 'thinking');
      onSent?.();
    } catch (e) {
      setText(thought);
      Alert.alert('Could not save', e instanceof Error ? e.message : String(e));
    }
  }

  function startVoice() {
    finishing.current = false;
    input.current?.blur();
    speech.reset();
    speech.startListening();
  }

  /** Stop and put what was heard in the box, to fix and send yourself — voice is never sent on its own. */
  async function finishVoice() {
    if (finishing.current) return;
    finishing.current = true;
    const heard = ((await speech.stopListening()) || speech.displayText).trim();
    speech.reset();
    if (heard) setText(t => (t.trim() ? `${t.trim()} ${heard}` : heard));
  }

  function cancelVoice() {
    finishing.current = true;
    speech.cancelListening();
    speech.reset();
  }

  // Asked from elsewhere (widget Type/Talk, Siri, pull-to-capture, a group's "Capture new").
  useEffect(() => {
    if (!request || !focused) return;
    clearRequest();
    if (request.mode === 'voice') return startVoice();
    setText(request.text ?? '');
    setGroupName(request.groupName);
    input.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- act once per request
  }, [request, focused]);

  // A pause after some words sends it (iOS would keep listening forever otherwise).
  useEffect(() => {
    if (!speech.isListening || !speech.displayText.trim()) return;
    const timer = setTimeout(finishVoice, SILENCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart the countdown on every new word
  }, [speech.isListening, speech.displayText]);

  // Android ends recognition by itself when you stop talking: put what it heard in the box. No Voice.stop() here —
  // stopping a recognizer that already ended is what raised "Client side error".
  useEffect(() => {
    if (speech.state !== 'idle' || !speech.transcript.trim() || finishing.current) return;
    finishing.current = true;
    const heard = speech.transcript.trim();
    speech.reset();
    setText(t => (t.trim() ? `${t.trim()} ${heard}` : heard));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to the recognizer finishing
  }, [speech.state, speech.transcript]);

  // Gentle breathing on the mic while listening, so it reads as "recording".
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!speech.isListening) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
        Animated.timing(breath, {toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [speech.isListening, breath]);

  const listening = speech.isListening || speech.isProcessing;
  // iOS keeps the bar above the keyboard by hand; Android resizes the window itself.
  const lift = floating && Platform.OS === 'ios' && keyboard > 0 ? keyboard + 8 : inset ?? tabBarBottom + TAB_BAR_HEIGHT + 12;

  return (
    <View
      style={[
        {flexDirection: 'row', alignItems: 'flex-end', gap: 8, minHeight: 56, padding: 6, paddingLeft: 4, borderRadius: 28, backgroundColor: designTokens.sheet, borderWidth: 1, borderColor: designTokens.surfaceBorder},
        floating ? {position: 'absolute', left: 16, right: 16, bottom: lift, boxShadow: designTokens.heroShadow} : {marginHorizontal: 16, marginBottom: 6},
      ]}>
      {listening ? (
        <>
          <Pressable onPress={cancelVoice} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cancel recording" style={{height: 44, paddingLeft: 12, justifyContent: 'center'}}>
            <Ionicons name="close" size={24} color={designTokens.textSecondary} />
          </Pressable>
          <View style={{flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4}}>
            <Text numberOfLines={3} style={{color: speech.displayText ? designTokens.textPrimary : designTokens.textTertiary, fontSize: 16, lineHeight: 22}}>
              {speech.displayText || 'Listening…'}
            </Text>
          </View>
          <Pressable onPress={finishVoice} accessibilityRole="button" accessibilityLabel="Stop recording">
            <Animated.View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: designTokens.accent,
                opacity: breath.interpolate({inputRange: [0, 1], outputRange: [1, 0.6]}),
              }}>
              <Ionicons name={speech.displayText ? 'checkmark' : 'mic'} size={22} color={designTokens.black} />
            </Animated.View>
          </Pressable>
        </>
      ) : (
        <>
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            placeholder={groupName ? `Something for ${groupName}` : 'Capture a thought'}
            placeholderTextColor={designTokens.textTertiary}
            accessibilityLabel="Capture a thought"
            multiline
            style={{
              flex: 1,
              minHeight: 44,
              maxHeight: 140,
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: 12,
              fontSize: 15,
              color: designTokens.textPrimary,
            }}
          />
          <Pressable
            onPress={text.trim() ? () => send(text) : startVoice}
            accessibilityRole="button"
            accessibilityLabel={text.trim() ? 'Send' : 'Speak a thought'}
            style={{width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.accent}}>
            <Ionicons name={text.trim() ? 'arrow-up' : 'mic'} size={22} color={designTokens.black} />
          </Pressable>
        </>
      )}
      {hints.length > 0 || flying ? (
        <View pointerEvents="none" style={{position: 'absolute', left: 0, right: 0, bottom: '100%', alignItems: 'flex-start', gap: 6, paddingBottom: 8}}>
          {flying ? (
            <Animated.View
              style={{
                alignSelf: 'flex-end',
                maxWidth: '85%',
                padding: 12,
                borderRadius: 18,
                backgroundColor: designTokens.surfaceRaised,
                opacity: fly.interpolate({inputRange: [0, 1], outputRange: [1, 0]}),
                transform: [
                  {translateY: fly.interpolate({inputRange: [0, 1], outputRange: [0, -220]})},
                  {scale: fly.interpolate({inputRange: [0, 1], outputRange: [1, 0.7]})},
                ],
              }}>
              <Text numberOfLines={3} style={{color: designTokens.textPrimary, fontSize: 15}}>
                {flying}
              </Text>
            </Animated.View>
          ) : null}
          {hints.length > 0 && !flying ? (
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
              {hints.map(h => (
                <View key={h} style={{paddingHorizontal: 12, height: 28, justifyContent: 'center', borderRadius: 14, backgroundColor: designTokens.sheet, borderWidth: 1, borderColor: designTokens.surfaceBorder}}>
                  <Text style={{color: designTokens.textSecondary, fontSize: 13, fontWeight: '500'}}>{h}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {speech.error && !listening ? (
        <Text style={{position: 'absolute', left: 20, top: -16, color: designTokens.accent, fontSize: 12}} numberOfLines={1}>
          {speech.error}
        </Text>
      ) : null}
    </View>
  );
}
