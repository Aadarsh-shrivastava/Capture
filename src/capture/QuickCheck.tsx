import moment from 'moment';
import {useEffect, useState, type ReactNode} from 'react';
import {Alert, Text, View} from 'react-native';

import {groupApi} from '@/api/groupApi';
import {itemApi} from '@/api/itemApi';
import {CAPTURE_TYPE_NAMES} from '@/capture/captureItemDraft';
import {classifyText} from '@/classifier';
import type {ItemWithType} from '@/models/item';
import {Appear, SwipeDismiss} from '@/motion';
import {itemRepository} from '@/repositories/itemRepository';
import {draftFromItemFull, saveItemDraft} from '@/services/captureItemService';
import {useDataVersionStore} from '@/store/dataVersionStore';
import {TypeDot} from '@/ui/components/List';
import {designTokens} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';
import {typeColor} from '@/ui/itemTypeConfig';

/** Swiped left: not now. Comes back next launch. */
// ponytail: "later" lasts until the app restarts; persist it if that's too soon.
const later = new Set<number>();

/** Put it in this bucket. saveItemDraft sees it was unsure, so the classifier learns the user's words → this type. */
async function sort(item: ItemWithType, typeName: string): Promise<void> {
  const [full, groups] = await Promise.all([itemApi.getItemFull(item.id), groupApi.getGroups()]);
  const current = draftFromItemFull(full, groups);
  // A new type starts from its own defaults (a Note becoming a Task gets a pending to-do).
  const fresh = typeName === current.typeName ? {} : {behaviorData: {}, optionalBehaviorNames: []};
  await saveItemDraft({...current, ...fresh, typeName, unsure: false}, item.id);
  await itemRepository.clearUnsure(item.id);
  useDataVersionStore.getState().bump();
}

function useUnsureItems(): ItemWithType[] {
  const version = useDataVersionStore(s => s.version);
  const [items, setItems] = useState<ItemWithType[]>([]);
  useEffect(() => {
    itemRepository.findUnsure().then(setItems).catch(() => {});
  }, [version]);
  return items;
}

/** Pale fill in a type's colour: the colour at 14% under the content (typeColor can be any hex). */
function Tint({color, children, style}: {color: string; children: ReactNode; style: object}) {
  return (
    <View style={[{overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6}, style]}>
      <View style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color, opacity: 0.14}} />
      {children}
    </View>
  );
}

function Bucket({label, guess, onPress}: {label: string; guess?: boolean; onPress: () => void}) {
  const color = typeColor(label);
  const body = (
    <>
      <TypeDot color={color} />
      <Text style={{color: guess ? color : designTokens.textPrimary, fontSize: 14, fontWeight: '500'}}>{label}</Text>
    </>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Put in ${label}`}>
      {guess ? (
        <Tint color={color} style={pill}>{body}</Tint>
      ) : (
        <View style={[pill, {flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: designTokens.chip}]}>{body}</View>
      )}
    </Pressable>
  );
}

const pill = {height: 36, paddingHorizontal: 12, borderRadius: 18};

/** Ruled lines under the header rule, every 36pt; the card clips the ones past its bottom. */
const RULES = Array.from({length: 12}, (_, i) => 64 + 36 * (i + 1));

/** Classifier confidence for this text (0..1), or null while it loads. */
function useConfidence(text: string): number | null {
  const [confidence, setConfidence] = useState<number | null>(null);
  useEffect(() => {
    setConfidence(null);
    classifyText(text).then(r => setConfidence(r.confidence)).catch(() => {});
  }, [text]);
  return confidence;
}

/**
 * Captures the classifier wasn't sure about, one ruled index card at a time: swipe right = its guess is right, swipe
 * left = decide later, or tap the bucket it belongs in. Unsure tasks stay out of Now until sorted.
 */
export function QuickCheck() {
  const items = useUnsureItems();
  // Sorted or put off here: gone at once, before the save comes back.
  const [handled, setHandled] = useState<number[]>([]);
  const queue = items.filter(i => !later.has(i.id) && !handled.includes(i.id));
  const item = queue[0];
  const text = item ? item.content?.trim() || item.title : '';
  const confidence = useConfidence(text);
  if (!item) return null;

  const hide = () => setHandled(h => [...h, item.id]);
  const put = (typeName: string) => {
    hide();
    sort(item, typeName).catch(e => {
      setHandled(h => h.filter(id => id !== item.id));
      Alert.alert('Could not sort', e instanceof Error ? e.message : 'Try again');
    });
  };
  const putOff = () => {
    later.add(item.id);
    hide();
  };
  const color = typeColor(item.typeName);
  const created = moment(item.createdAt);
  const from = created.isSame(moment(), 'day') ? created.format('h:mm A') : created.calendar(null, {lastDay: '[Yesterday]', sameElse: 'ddd D MMM', lastWeek: 'dddd'});

  return (
    <View>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8}}>
        <Text style={{color: designTokens.textSecondary, fontSize: 13}}>Where does this go?</Text>
        {queue.length > 1 ? <Text style={{color: designTokens.textTertiary, fontSize: 13, fontVariant: ['tabular-nums']}}>{queue.length} to sort</Text> : null}
      </View>
      <View>
        {queue.length > 1 ? (
          // The next card in the pile, peeking out under this one.
          <View style={{position: 'absolute', left: 12, right: 12, top: 16, bottom: -12, borderRadius: 12, borderWidth: 1, borderColor: designTokens.surfaceBorder, backgroundColor: designTokens.card}} />
        ) : null}
        {/* New card per item (key): it pops in, and a fresh swipe starts from the middle. */}
        <Appear key={item.id} from="up" duration={260}>
          <SwipeDismiss onDismiss={side => (side > 0 ? put(item.typeName) : putOff())}>
            <View style={{minHeight: 280, borderRadius: 12, borderWidth: 1, borderColor: designTokens.surfaceBorder, backgroundColor: designTokens.card, boxShadow: designTokens.heroShadow}}>
              {/* The index card: an accent header rule and faint lines under it. Clipped here, so the shadow isn't. */}
              <View pointerEvents="none" style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, overflow: 'hidden'}}>
                <View style={{position: 'absolute', top: 64, left: 0, right: 0, height: 1, backgroundColor: designTokens.accent, opacity: 0.5}} />
                {RULES.map(top => (
                  <View key={top} style={{position: 'absolute', top, left: 0, right: 0, height: 1, backgroundColor: designTokens.divider}} />
                ))}
              </View>
              <View style={{flex: 1, padding: 24}}>
                <Text style={{color: designTokens.textTertiary, fontSize: 14, lineHeight: 16, fontVariant: ['tabular-nums']}}>{from}</Text>
                <Text numberOfLines={4} style={{color: designTokens.textPrimary, fontSize: 22, fontWeight: '500', lineHeight: 28, marginVertical: 'auto', paddingVertical: 32}}>
                  {text}
                </Text>
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                  <Tint color={color} style={{height: 28, paddingHorizontal: 12, borderRadius: 14}}>
                    <TypeDot color={color} />
                    <Text style={{color, fontSize: 14, fontWeight: '500'}}>{item.typeName}?</Text>
                  </Tint>
                  {confidence !== null ? (
                    <View accessibilityLabel={`${Math.round(confidence * 100)}% sure`} style={{width: 72, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: designTokens.chip}}>
                      <View style={{width: `${Math.max(confidence * 100, 6)}%`, height: '100%', borderRadius: 3, backgroundColor: color}} />
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </SwipeDismiss>
        </Appear>
      </View>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, marginTop: queue.length > 1 ? 28 : 16, marginBottom: 12}}>
        <Text style={{color: designTokens.textTertiary, fontSize: 14}}>← Later</Text>
        <Text style={{color: designTokens.textTertiary, fontSize: 14}}>{item.typeName} →</Text>
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {CAPTURE_TYPE_NAMES.map(t => (
          <Bucket key={t} label={t} guess={t === item.typeName} onPress={() => put(t)} />
        ))}
        <Pressable onPress={putOff} accessibilityRole="button" accessibilityLabel="Decide later" style={{height: 36, justifyContent: 'center', paddingHorizontal: 8}}>
          <Text style={{color: designTokens.textSecondary, fontSize: 14, fontWeight: '500'}}>Later</Text>
        </Pressable>
      </View>
    </View>
  );
}
