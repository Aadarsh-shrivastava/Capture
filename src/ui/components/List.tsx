import {Ionicons} from '@expo/vector-icons';
import {Children, Fragment, type ReactNode} from 'react';
import {Text, View} from 'react-native';

import {designTokens, radius} from '@/ui/designTokens';
import {Pressable} from '@/ui/HapticPressable';

type ListGroupProps = {
  /** Small sentence-case label above the group. */
  label?: string;
  /** Right side of the label row, e.g. a "New" link. */
  labelAction?: ReactNode;
  /** Muted line under the group. */
  footer?: string;
  /** Where row dividers start from the left edge, so they line up with the row text. */
  inset?: number;
  children: ReactNode;
};

/** Inset grouped list: one card, rows split by hairlines. */
export function ListGroup({label, labelAction, footer, inset = 16, children}: ListGroupProps) {
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View>
      {label ? (
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8}}>
          <Text style={{color: designTokens.textSecondary, fontSize: 12}}>{label}</Text>
          {labelAction}
        </View>
      ) : null}
      {rows.length ? (
        <View style={{borderRadius: radius.md + 2, overflow: 'hidden', backgroundColor: designTokens.card, borderWidth: 1, borderColor: designTokens.surfaceBorder}}>
          {rows.map((row, i) => (
            <Fragment key={i}>
              {i > 0 ? <View style={{height: 1, marginLeft: inset, backgroundColor: designTokens.divider}} /> : null}
              {row}
            </Fragment>
          ))}
        </View>
      ) : null}
      {footer ? <Text style={{color: designTokens.textTertiary, fontSize: 13, lineHeight: 18, paddingHorizontal: 16, paddingTop: 8}}>{footer}</Text> : null}
    </View>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Left of the title: a type dot, a check, an icon. */
  leading?: ReactNode;
  /** Right side: a string value, a switch… With onPress and no trailing, a chevron. */
  trailing?: ReactNode;
  /** Shows the chevron after a string trailing value too. */
  chevron?: boolean;
  titleColor?: string;
  done?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

/** One row of a ListGroup: 44 tall, 16 side padding. */
export function ListRow({title, subtitle, leading, trailing, chevron, titleColor, done, onPress, onLongPress}: ListRowProps) {
  const value = typeof trailing === 'string' ? <Text style={{color: designTokens.textTertiary, fontSize: 13, fontVariant: ['tabular-nums']}}>{trailing}</Text> : trailing;
  const showChevron = chevron || (onPress && trailing === undefined);
  const body = (pressed: boolean) => (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: pressed ? designTokens.cardPressed : 'transparent'}}>
      {leading}
      <View style={{flex: 1, gap: 2}}>
        <Text
          numberOfLines={2}
          style={{color: done ? designTokens.textTertiary : titleColor ?? designTokens.textPrimary, fontSize: 15, lineHeight: 20, textDecorationLine: done ? 'line-through' : 'none'}}>
          {title}
        </Text>
        {subtitle ? <Text numberOfLines={1} style={{color: designTokens.textSecondary, fontSize: 12, lineHeight: 16}}>{subtitle}</Text> : null}
      </View>
      {value}
      {showChevron ? <Ionicons name="chevron-forward" size={18} color={designTokens.textTertiary} /> : null}
    </View>
  );
  if (!onPress && !onLongPress) return body(false);
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} pressScale={false} accessibilityRole="button">
      {({pressed}) => body(pressed)}
    </Pressable>
  );
}

/** The signature: an 8px dot in the thought's type colour. */
export function TypeDot({color, size = 8}: {color: string; size?: number}) {
  return <View style={{width: size, height: size, borderRadius: size / 2, backgroundColor: color}} />;
}

/** Round 36pt header button: card fill, hairline, an icon, optional count badge. */
export function RoundButton({icon, label, onPress, badge}: {icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; badge?: number}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      style={{width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.card, borderWidth: 1, borderColor: designTokens.surfaceBorder}}>
      <Ionicons name={icon} size={18} color={designTokens.textPrimary} />
      {badge ? (
        <View style={{position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: designTokens.accent, borderWidth: 2, borderColor: designTokens.black}}>
          <Text style={{color: designTokens.black, fontSize: 12, fontWeight: '600'}}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
