import {Ionicons} from '@expo/vector-icons';
import {Text, View} from 'react-native';

import {Pressable} from '@/ui/HapticPressable';
import {isItemMascot, ItemMascot} from '@/mascot';
import {TypeDot} from '@/ui/components/List';
import {designTokens, radius} from '@/ui/designTokens';
import {formatRelativeDay} from '@/ui/formatDateTime';
import {getItemTypeConfig, typeColor} from '@/ui/itemTypeConfig';

type ItemCardProps = {
  title: string;
  typeName: string;
  createdAt: string;
  /** Replaces the type's name in the meta line (e.g. "To do"). */
  label?: string;
  /** Sticker key; shown instead of the type dot when set. */
  mascot?: string | null;
  /** Extra meta shown after the date, e.g. a due label. */
  meta?: string | null;
  onPress?: () => void;
  onLongPress?: () => void;
};

/** Flat item row — type dot (or sticker), title, meta line. Prefer ListGroup + ListRow in new lists. */
export function ItemCard({title, typeName, createdAt, label, mascot, meta, onPress, onLongPress}: ItemCardProps) {
  const config = getItemTypeConfig(typeName);
  const metaLine = [label ?? config.label, meta || formatRelativeDay(createdAt)].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      pressScale={false}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({pressed}) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 52,
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: pressed ? designTokens.cardPressed : 'transparent',
      })}>
      {isItemMascot(mascot) ? <ItemMascot mascot={mascot} size={32} /> : <TypeDot color={typeColor(typeName)} />}

      <View style={{flex: 1, gap: 2}}>
        <Text numberOfLines={2} style={{color: designTokens.textPrimary, fontSize: 15, lineHeight: 22}}>
          {title}
        </Text>
        <Text numberOfLines={1} style={{color: designTokens.textSecondary, fontSize: 13, lineHeight: 18}}>
          {metaLine}
        </Text>
      </View>
    </Pressable>
  );
}

type TypeTileProps = {
  typeName: string;
  count: number;
  onPress: () => void;
};

/** "3 items" / "1 item"; empty for 0. */
export function itemCountLabel(count: number): string {
  return count > 0 ? `${count} ${count === 1 ? 'item' : 'items'}` : '';
}

/** Library tile: count and chevron on top, type dot and name at the bottom. */
export function TypeTile({typeName, count, onPress}: TypeTileProps) {
  const config = getItemTypeConfig(typeName);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${config.plural}, ${count}`}
      style={({pressed}) => ({
        height: 72,
        padding: 16,
        justifyContent: 'space-between',
        borderRadius: radius.md + 2,
        borderWidth: 1,
        borderColor: designTokens.surfaceBorder,
        backgroundColor: pressed ? designTokens.cardPressed : designTokens.card,
      })}>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start'}}>
        <Text style={{color: designTokens.textPrimary, fontSize: 20, lineHeight: 24, fontWeight: '500', fontVariant: ['tabular-nums']}}>{count}</Text>
        <Ionicons name="chevron-forward" size={16} color={designTokens.textTertiary} />
      </View>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <TypeDot color={typeColor(typeName)} />
        <Text numberOfLines={1} style={{flex: 1, color: designTokens.textPrimary, fontSize: 16, lineHeight: 20, fontWeight: '500'}}>
          {config.plural}
        </Text>
      </View>
    </Pressable>
  );
}
