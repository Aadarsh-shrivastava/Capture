import {Ionicons} from '@expo/vector-icons';
import {useState} from 'react';
import {Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Appear} from '@/motion';
import {CharacterPicker} from '@/mascot';
import {Avatar, pickProfilePhoto, useProfileStore} from '@/profile';
import {TypeDot} from '@/ui/components/List';
import {IconTile, PrimaryButton} from '@/ui/components/Primitives';
import {ThemePicker} from '@/ui/components/ThemePicker';
import {useThemeStore} from '@/store/themeStore';
import {designTokens, radius} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';
import {typeColor} from '@/ui/itemTypeConfig';
import {createVault, VAULT_LOCATIONS, type VaultLocation} from '@/vault';

type Step = 'welcome' | 'vault' | 'profile';

const LOCATION_ICONS: Record<VaultLocation, keyof typeof Ionicons.glyphMap> = {
  files: 'phone-portrait-outline',
  private: 'lock-closed-outline',
};

/** A few captures already sorted, sitting where they landed (positions from the design's `.float`). */
const SAMPLES = [
  {type: 'Task', text: 'Call the bank', at: {left: 0, top: 32}},
  {type: 'Idea', text: 'Podcast idea', at: {right: 4, top: 120}},
  {type: 'Journal', text: 'Great walk today', at: {left: 32, top: 208}},
  {type: 'Note', text: 'Wifi is bluefox42', at: {right: 32, top: 280}},
] as const;

function fieldStyle() {
  return {
    height: 56,
    backgroundColor: designTokens.field,
    borderWidth: 1,
    borderColor: designTokens.surfaceBorder,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    color: designTokens.textPrimary,
    fontSize: 20,
  };
}

function Question({children}: {children: string}) {
  return (
    <Text style={{color: designTokens.textPrimary, fontSize: 22, lineHeight: 28, fontWeight: '600', paddingVertical: 24}}>
      {children}
    </Text>
  );
}

function Wordmark() {
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
      <View style={{width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.accent}}>
        <Ionicons name="add" size={18} color={designTokens.black} />
      </View>
      <Text style={{color: designTokens.textPrimary, fontSize: 15, fontWeight: '600'}}>Capture</Text>
    </View>
  );
}

/** First run: create the vault (where all data lives), then a basic profile. The model download follows (ModelGate). */
/** `preview`: replay for dev — the vault step just moves on instead of creating a vault. */
export function OnboardingFlow({onDone, preview = false}: {onDone: () => void; preview?: boolean}) {
  const insets = useSafeAreaInsets();
  const profile = useProfileStore();
  const [step, setStep] = useState<Step>('welcome');
  // Re-render on a theme pick so the colours update here; the app tree remounts, onboarding keeps its step.
  useThemeStore(s => s.themeName);
  const [vaultName, setVaultName] = useState('My Vault');
  const [location, setLocation] = useState<VaultLocation>('files');
  const [name, setName] = useState(profile.name);
  const [busy, setBusy] = useState(false);

  async function makeVault() {
    setBusy(true);
    try {
      if (!preview) await createVault(vaultName, location);
      setStep('profile');
    } catch (err) {
      Alert.alert('Could not create the vault', err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function choosePhoto() {
    try {
      const photo = await pickProfilePhoto(profile.photo);
      if (photo) profile.update({name: profile.name, avatar: profile.avatar, photo});
    } catch (err) {
      Alert.alert('Could not use that photo', err instanceof Error ? err.message : String(err));
    }
  }

  function finish() {
    profile.update({name, avatar: profile.avatar, photo: profile.photo});
    onDone();
  }

  const stepIndex = step === 'vault' ? 0 : 1;

  return (
    <KeyboardAvoidingView
      style={{flex: 1, backgroundColor: designTokens.black}}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{flexGrow: 1, paddingHorizontal: step === 'welcome' ? 24 : 20, paddingTop: insets.top + (step === 'welcome' ? 24 : 16)}}
        keyboardShouldPersistTaps="handled">
        {step === 'welcome' ? (
          <View style={{flex: 1}}>
            <Wordmark />
            <Appear from="up" duration={400} style={{height: 328, marginTop: 20}}>
              {SAMPLES.map(sample => (
                <View
                  key={sample.text}
                  style={{
                    position: 'absolute',
                    ...sample.at,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    height: 44,
                    paddingHorizontal: 16,
                    borderRadius: 22,
                    backgroundColor: designTokens.card,
                    borderWidth: 1,
                    borderColor: designTokens.surfaceBorder,
                  }}>
                  <TypeDot color={typeColor(sample.type)} />
                  <Text style={{color: designTokens.textPrimary, fontSize: 16}}>{sample.text}</Text>
                </View>
              ))}
            </Appear>
            <Text style={{marginTop: 'auto', color: designTokens.textPrimary, fontSize: 28, lineHeight: 34, fontWeight: '600'}}>
              {'Say it once,\nCapture sorts it'}
            </Text>
            <Text style={{color: designTokens.textSecondary, fontSize: 15, lineHeight: 24, marginTop: 16, marginBottom: 32, maxWidth: 320}}>
              Dump thoughts, tasks and notes in your own words. Capture sorts them out on your phone, with nothing sent anywhere.
            </Text>
          </View>
        ) : (
          <Appear key={step} from="up">
            <View style={{flexDirection: 'row', gap: 8}} accessibilityLabel={`Step ${stepIndex + 1} of 2`}>
              {[0, 1].map(i => (
                <View key={i} style={{flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= stepIndex ? designTokens.accent : designTokens.surfaceBorder}} />
              ))}
            </View>

            {step === 'vault' ? (
              <>
                <Question>Where should it live?</Question>
                <Text style={{color: designTokens.textSecondary, fontSize: 15, lineHeight: 22, marginTop: -12, marginBottom: 24}}>
                  One folder holds everything: your items, the AI model and your photos.
                </Text>
                <View style={{gap: 12}}>
                  {VAULT_LOCATIONS.map(option => {
                    const active = option.value === location;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => setLocation(option.value)}
                        accessibilityRole="radio"
                        accessibilityState={{selected: active}}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                          padding: 16,
                          borderRadius: 16,
                          backgroundColor: designTokens.card,
                          borderWidth: 1.5,
                          borderColor: active ? designTokens.accent : designTokens.surfaceBorder,
                        }}>
                        <IconTile
                          icon={LOCATION_ICONS[option.value]}
                          size={40}
                          iconSize={20}
                          color={active ? designTokens.accent : designTokens.textSecondary}
                          background={active ? designTokens.accentMuted : designTokens.chip}
                        />
                        <View style={{flex: 1, gap: 2}}>
                          <Text style={{color: designTokens.textPrimary, fontSize: 15, fontWeight: '500'}}>{option.label}</Text>
                          <Text style={{color: designTokens.textSecondary, fontSize: 14, lineHeight: 20}}>{option.hint}</Text>
                        </View>
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            borderWidth: 1.5,
                            borderColor: active ? designTokens.accent : designTokens.textTertiary,
                            backgroundColor: active ? designTokens.accent : 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          {active ? <Ionicons name="checkmark" size={14} color={designTokens.black} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={{color: designTokens.textSecondary, fontSize: 13, marginTop: 24, marginBottom: 8}}>Vault name</Text>
                <TextInput value={vaultName} onChangeText={setVaultName} placeholder="Vault name" placeholderTextColor={designTokens.textTertiary} style={fieldStyle()} />
              </>
            ) : null}

            {step === 'profile' ? (
              <>
                <Question>{"What's your name?"}</Question>
                <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={designTokens.textTertiary} style={fieldStyle()} />
                <Pressable onPress={choosePhoto} style={{alignItems: 'center', gap: 8, marginTop: 32, marginBottom: 24}}>
                  <Avatar size={112} />
                  <Text style={{color: designTokens.textTertiary, fontSize: 13}}>{profile.photo ? 'Change photo' : 'Add a photo (optional)'}</Text>
                </Pressable>
                <Text style={{color: designTokens.textSecondary, fontSize: 13, marginBottom: 8}}>Pick a companion and a look</Text>
                <View style={{marginBottom: 20}}>
                  <CharacterPicker />
                </View>
                <View style={{marginBottom: 24}}>
                  <ThemePicker />
                </View>
              </>
            ) : null}
          </Appear>
        )}
      </ScrollView>

      <View style={{paddingHorizontal: step === 'welcome' ? 24 : 20, paddingTop: 8, paddingBottom: insets.bottom + 16}}>
        {step === 'welcome' ? (
          <>
            <PrimaryButton label="Get started" onPress={() => setStep('vault')} />
            <Text style={{textAlign: 'center', color: designTokens.textTertiary, fontSize: 13, marginTop: 12}}>Private, stays on this phone</Text>
          </>
        ) : null}
        {step === 'vault' ? (
          <PrimaryButton label="Create vault" loading={busy} disabled={!vaultName.trim()} onPress={makeVault} />
        ) : null}
        {step === 'profile' ? <PrimaryButton label={name.trim() ? 'Finish' : 'Skip for now'} onPress={finish} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}
