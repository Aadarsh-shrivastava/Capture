import {Ionicons} from '@expo/vector-icons';
import moment from 'moment';
import * as Haptics from 'expo-haptics';
import {useRef, type ReactNode} from 'react';
import {ActivityIndicator, Animated, PanResponder, Text, useWindowDimensions, View} from 'react-native';

import {Pressable} from '@/ui/HapticPressable';
import {formatDueLabel} from '@/domain/focusPriority';
import {formatTimeOnly} from '@/ui/formatDateTime';
import type {FocusTask} from '@/models/focusTask';
import {designTokens} from '@/ui/designTokens';
import {Mascot, type MascotPose} from '@/mascot';
import {ListRow} from '@/ui/components/List';

/** Past this (px), or flicked faster than FLICK, a release commits the swipe instead of snapping back. */
const SWIPE_DISTANCE = 110;
const SWIPE_FLICK = 0.6;
/** Pull-down to snooze: drag this far (finger px) and let go slowly — a drop, not a flick. A flick is the page's pull. */
const DROP_DISTANCE = 160;

type SwipeAction = {label: string; icon: keyof typeof Ionicons.glyphMap; onSwipe: () => void};

type SwipeCardProps = {
  /** Accent line above the title ("Now · 10:30", "Come back"). */
  eyebrow: string;
  /** Right of the eyebrow (the item's type). */
  badge?: string;
  title: string;
  content?: string | null;
  meta?: string | null;
  onPress: () => void;
  onLongPress?: () => void;
  /** Swiped right: the card stays off-screen (whatever replaces it slides in). */
  right: SwipeAction;
  /** Swiped left. `springBack`: the card returns (e.g. behind a sheet that can be cancelled). */
  left: SwipeAction & {springBack?: boolean};
  /** Pulled down: the card springs back (e.g. pushed later, and the next task takes its place). */
  down?: SwipeAction;
  /** Muted line under the card, e.g. "← hide for now · next →". */
  hint?: string;
  /** Extra controls at the bottom. As a function it gets `fling`, to send the card off like a swipe (1 = right, -1 = left). */
  footer?: ReactNode | ((fling: (side: 1 | -1) => void) => ReactNode);
};

function SwipeHint({label, icon, opacity, side}: {label: string; icon: keyof typeof Ionicons.glyphMap; opacity: Animated.AnimatedInterpolation<number> | Animated.AnimatedMultiplication<number>; side: 'left' | 'right'}) {
  return (
    <Animated.View style={{position: 'absolute', top: 20, [side]: 20, opacity, flexDirection: 'row', alignItems: 'center', gap: 6}}>
      <Ionicons name={icon} size={18} color={designTokens.textPrimary} />
      <Text style={{color: designTokens.textPrimary, fontSize: 15, fontWeight: '600'}}>{label}</Text>
    </Animated.View>
  );
}

/** The big card: tap to open, swipe right / left for its two actions. Used for the Now task and for things coming back. */
export function SwipeCard({eyebrow, badge, title, content, meta, onPress, onLongPress, right, left, down, hint, footer}: SwipeCardProps) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  /** Which way this drag goes, decided once at the start: sideways swipe or pull down. */
  const axis = useRef<'x' | 'y'>('x');
  /** Past the drop point in this drag (one tick when crossing it, so you know letting go will drop). */
  const armed = useRef(false);
  const {width} = useWindowDimensions();
  const latest = useRef({right, left, down, width});
  latest.current = {right, left, down, width};

  /** Off the screen to that side, then its action (refs only, so the pan responder's copy stays current). */
  function fling(side: number) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.timing(x, {toValue: side * latest.current.width * 1.5, duration: 220, useNativeDriver: true}).start(() => {
      if (side > 0) return latest.current.right.onSwipe();
      latest.current.left.onSwipe();
      if (latest.current.left.springBack) Animated.spring(x, {toValue: 0, friction: 7, useNativeDriver: true}).start();
    });
  }

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => {
        if (Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5) axis.current = 'x';
        else if (latest.current.down && g.dy > 10 && g.dy > Math.abs(g.dx) * 1.5) axis.current = 'y';
        else return false;
        return true;
      },
      // Once claimed, keep the gesture — don't hand it to the vertical scroll mid-swipe.
      onPanResponderTerminationRequest: () => false,
      // Pulled down: follows the finger at half speed, so it feels held back.
      onPanResponderMove: (_, g) => {
        if (axis.current === 'x') return x.setValue(g.dx);
        y.setValue(Math.max(0, g.dy) / 2);
        if (g.dy >= DROP_DISTANCE !== armed.current) {
          armed.current = !armed.current;
          if (armed.current) void Haptics.selectionAsync();
        }
      },
      onPanResponderRelease: (_, g) => {
        if (axis.current === 'y') {
          armed.current = false;
          if (g.dy >= DROP_DISTANCE && g.vy < SWIPE_FLICK) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            latest.current.down?.onSwipe();
          }
          Animated.spring(y, {toValue: 0, friction: 6, useNativeDriver: true}).start();
          return;
        }
        if (Math.abs(g.dx) < SWIPE_DISTANCE && Math.abs(g.vx) < SWIPE_FLICK) {
          Animated.spring(x, {toValue: 0, friction: 6, useNativeDriver: true}).start();
          return;
        }
        fling(Math.sign(g.dx || g.vx));
      },
      onPanResponderTerminate: () => {
        Animated.spring(x, {toValue: 0, useNativeDriver: true}).start();
        Animated.spring(y, {toValue: 0, useNativeDriver: true}).start();
      },
    }),
  ).current;

  const rotate = x.interpolate({inputRange: [-width, 0, width], outputRange: ['-12deg', '0deg', '12deg']});
  const rightHint = x.interpolate({inputRange: [0, SWIPE_DISTANCE], outputRange: [0, 1], extrapolate: 'clamp'});
  const leftHint = x.interpolate({inputRange: [-SWIPE_DISTANCE, 0], outputRange: [1, 0], extrapolate: 'clamp'});
  // The eyebrow line makes room for the swipe hints, which appear in the same spot.
  const downHint = y.interpolate({inputRange: [DROP_DISTANCE / 4, DROP_DISTANCE / 2], outputRange: [0, 1], extrapolate: 'clamp'});
  const headerFade = Animated.multiply(
    x.interpolate({inputRange: [-SWIPE_DISTANCE / 2, 0, SWIPE_DISTANCE / 2], outputRange: [0, 1, 0], extrapolate: 'clamp'}),
    y.interpolate({inputRange: [0, DROP_DISTANCE / 4], outputRange: [1, 0], extrapolate: 'clamp'}),
  );

  return (
    <Animated.View {...pan.panHandlers} style={{transform: [{translateX: x}, {translateY: y}, {rotate}]}}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityHint={`Swipe right to ${right.label.toLowerCase()}, left to ${left.label.toLowerCase()}`}
        accessibilityActions={[{name: 'right', label: right.label}, {name: 'left', label: left.label}, ...(down ? [{name: 'down', label: down.label}] : [])]}
        onAccessibilityAction={e => ({right, left, down}[e.nativeEvent.actionName as 'right' | 'left' | 'down']?.onSwipe())}
        style={{
          padding: 20,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: designTokens.surfaceBorder,
          backgroundColor: designTokens.card,
        }}>
        {/* Swiping right reveals its label on the left edge, and vice versa — the side being uncovered. */}
        <SwipeHint label={right.label} icon={right.icon} opacity={rightHint} side="left" />
        <SwipeHint label={left.label} icon={left.icon} opacity={leftHint} side="right" />
        {down ? <SwipeHint label={down.label} icon={down.icon} opacity={downHint} side="left" /> : null}
        <Animated.View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', opacity: headerFade}}>
          <Text style={{color: designTokens.accent, fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums']}}>{eyebrow}</Text>
          {badge ? <Text style={{color: designTokens.textTertiary, fontSize: 13}}>{badge}</Text> : null}
        </Animated.View>
        <Text style={{color: designTokens.textPrimary, fontSize: 20, fontWeight: '600', lineHeight: 26, marginTop: 4}}>
          {title}
        </Text>
        {content ? (
          <Text numberOfLines={3} style={{color: designTokens.textSecondary, fontSize: 15, lineHeight: 20, marginTop: 8}}>
            {content}
          </Text>
        ) : null}
        {meta ? (
          <Text style={{color: designTokens.textTertiary, fontSize: 13, lineHeight: 18, marginTop: 8}}>{meta}</Text>
        ) : null}
        {hint ? (
          <Text style={{color: designTokens.textTertiary, fontSize: 13, marginTop: 20}}>{hint}</Text>
        ) : null}
        {typeof footer === 'function' ? footer(fling) : footer}
      </Pressable>
    </Animated.View>
  );
}

const isOverdue = (task: FocusTask) => Boolean(task.dueAt) && moment(task.dueAt).isBefore(moment(), 'day');

/** Right side of a task: its time when it has one, "2 days overdue" when late, else nothing (the day is the context). */
function dueText(task: FocusTask): string | null {
  if (!task.dueAt) return null;
  if (moment(task.dueAt).isBefore(moment(), 'day')) return formatDueLabel(task.dueAt);
  return formatTimeOnly(task.dueAt) || null;
}

/** 44-tall capsule button: `primary` is the accent fill, else card with a hairline. */
function CardButton({label, primary, onPress}: {label: string; primary?: boolean; onPress: () => void}) {
  return (
    <Pressable
      onPress={onPress}
      haptic={false}
      accessibilityRole="button"
      style={{
        flex: 1,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? designTokens.accent : designTokens.card,
        borderWidth: primary ? 0 : 1,
        borderColor: designTokens.surfaceBorder,
      }}>
      <Text style={{color: primary ? designTokens.black : designTokens.textPrimary, fontSize: 15, fontWeight: '600'}}>{label}</Text>
    </Pressable>
  );
}

type NowCardProps = {
  task: FocusTask;
  onPress: () => void;
  onLongPress?: () => void;
  /** Swiped right (or Done). The card stays off-screen; the next task replaces it. */
  onComplete: () => void;
  /** Swiped left. The card springs back behind the date sheet, so cancelling shows it again. */
  onReschedule: () => void;
  /** Pulled down (or Later): pushed 2 hours later. */
  onSnooze?: () => void;
};

/** Card for the one task to do now: Done / Later, swipe right to complete, left to reschedule, pull down for +2 h, tap to open. */
export function NowCard({task, onPress, onLongPress, onComplete, onReschedule, onSnooze}: NowCardProps) {
  return (
    <SwipeCard
      eyebrow={['Now', dueText(task)].filter(Boolean).join(' · ')}
      title={task.title}
      meta={task.estimatedMinutes ? `${task.estimatedMinutes} min` : null}
      onPress={onPress}
      onLongPress={onLongPress}
      right={{label: 'Done', icon: 'checkmark', onSwipe: onComplete}}
      left={{label: 'Reschedule', icon: 'calendar-outline', onSwipe: onReschedule, springBack: true}}
      down={onSnooze ? {label: '+2 hours', icon: 'time-outline', onSwipe: onSnooze} : undefined}
      footer={fling => (
        <View style={{flexDirection: 'row', gap: 8, marginTop: 20}}>
          <CardButton label="Done" primary onPress={() => fling(1)} />
          {/* Later: +2 h when it can snooze, else pick a day. */}
          <CardButton label="Later" onPress={onSnooze ?? (() => fling(-1))} />
        </View>
      )}
    />
  );
}

/** 24pt check circle: hairline ring, accent fill with a check when done. Tappable when `onPress` is given. */
export function CheckCircle({done, onPress}: {done?: boolean; onPress?: () => void}) {
  const circle = (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: done ? designTokens.accent : designTokens.textTertiary,
        backgroundColor: done ? designTokens.accent : 'transparent',
      }}>
      {done ? <Ionicons name="checkmark" size={14} color={designTokens.black} /> : null}
    </View>
  );
  if (!onPress || done) return circle;
  return (
    <Pressable onPress={onPress} haptic="selection" hitSlop={10} accessibilityRole="button" accessibilityLabel="Mark done">
      {circle}
    </Pressable>
  );
}

type NextTaskRowProps = {
  task: FocusTask;
  onPress: () => void;
  onLongPress?: () => void;
  /** Check circle tapped. */
  onComplete?: () => void;
  /** Ticked off (e.g. sliding out after completing). */
  done?: boolean;
};

/** One task in a ListGroup: check circle, title, its time on the right. Opaque, so swipe actions stay behind it. */
export function NextTaskRow({task, onPress, onLongPress, onComplete, done}: NextTaskRowProps) {
  return (
    <View style={{backgroundColor: designTokens.card}}>
      <ListRow
        title={task.title}
        leading={<CheckCircle done={done || Boolean(task.completedAt)} onPress={onComplete} />}
        trailing={
          isOverdue(task) ? <Text style={{color: designTokens.accent, fontSize: 15}}>Overdue</Text> : dueText(task) ?? null
        }
        done={done || Boolean(task.completedAt)}
        onPress={onPress}
        onLongPress={onLongPress}
      />
    </View>
  );
}

function emptyMessage(hour = new Date().getHours()): {title: string; body: string; pose: MascotPose} {
  if (hour < 12) return {title: 'Fresh start', body: "What's first today? Pull down or tap + to capture.", pose: 'wink'};
  if (hour < 18) return {title: 'Nothing pressing', body: 'Good moment to capture something you have been putting off.', pose: 'thinking'};
  return {title: 'Quiet evening', body: 'Anything for tomorrow? Capture it now and sleep on a clear head.', pose: 'sleeping'};
}

/** `allDone`: everything due today was completed — celebrate instead of "fresh start". */
export function FocusEmptyState({allDone = false}: {allDone?: boolean}) {
  const message = allDone
    ? {title: "You're all done for today", body: "Everything's ticked off. Anything more for today? Tap + — or take the win.", pose: 'happy' as MascotPose}
    : emptyMessage();
  return (
    <View style={{paddingVertical: 48, alignItems: 'center', gap: 8}}>
      <Mascot pose={message.pose} width={140} />
      <Text style={{color: designTokens.textSecondary, fontSize: 16, fontWeight: '500'}}>
        {message.title}
      </Text>
      <Text style={{color: designTokens.textTertiary, fontSize: 14, textAlign: 'center', lineHeight: 20}}>
        {message.body}
      </Text>
    </View>
  );
}

/** Nothing to do until the next timed task: the mascot, relaxed, and when that is. */
export function FreeStretch({until}: {until: string}) {
  return (
    <View style={{paddingVertical: 28, alignItems: 'center', gap: 6}}>
      <Mascot pose="cool" width={110} />
      <Text style={{color: designTokens.textSecondary, fontSize: 16, fontWeight: '500'}}>Free until {until}</Text>
      <Text style={{color: designTokens.textTertiary, fontSize: 14}}>Nothing to do before then.</Text>
    </View>
  );
}

export function FocusLoadingState() {
  return (
    <View style={{paddingVertical: 48, alignItems: 'center'}}>
      <ActivityIndicator color={designTokens.accent} />
    </View>
  );
}
