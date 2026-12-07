import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { GameText } from '@/components/GameText';
import { CUSTOMER_COUNT, ITEM_KINDS, ITEM_NAMES, ITEM_SELECTION, SELECTION_CLOSE, SELECTION_MOTION_MS, newlyUnlockedKind, unlockedKinds, type Action, type State } from './game';
import { Character, SeaItem } from './PortraitArt';
import { Button } from './Button';
import { ItemLock } from './UnlockReward';
import { useReducedMotion } from './GameMotion';

/** The same selection controls now live on the notebook handed out by the cashier. */
export function ItemSelection({ state, wide, dispatch }: { state: State; wide: boolean; dispatch: (action: Action) => void }) {
  const available = unlockedKinds(state.totalServed);
  const next = ITEM_KINDS[available.length];
  const justUnlocked = newlyUnlockedKind(state.totalServed);
  const closing = state.screen === SELECTION_CLOSE;
  const reduced = useReducedMotion(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  const frame = wide ? { x: 170, y: 145, w: 760, h: 370 } : { x: 18, y: 168, w: 354, h: 566 };
  const origin = wide ? { x: 790, y: 440, w: 200, h: 115 } : { x: 210, y: 470, w: 165, h: 120 };
  useEffect(() => {
    setReady(false);
    if (reduced === null) return;
    const animation = Animated.timing(progress, { toValue: closing ? 0 : 1, duration: reduced ? 0 : SELECTION_MOTION_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    animation.start(({ finished }) => { if (finished && !closing) setReady(true); });
    return () => animation.stop();
  }, [closing, progress, reduced]);
  return <View pointerEvents="box-none" testID={closing ? 'shell-selection-closing' : 'shell-item-selection'} style={{ position: 'absolute', inset: 0 }}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: '#123D7755', opacity: progress }} />
    <Animated.View testID="shell-selection-notebook" accessibilityLabel="담고 싶은 물품을 고르는 주문서" pointerEvents={ready && state.screen === ITEM_SELECTION ? 'auto' : 'none'} style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.w, height: frame.h, borderRadius: 28, borderWidth: 4, borderColor: 'white', backgroundColor: '#EEFCFF', boxShadow: '0 7px 0 #74CFE2', transform: [
      { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [origin.x + origin.w / 2 - frame.x - frame.w / 2, 0] }) },
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [origin.y + origin.h / 2 - frame.y - frame.h / 2, 0] }) },
      { scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [origin.w / frame.w, 1] }) },
      { scaleY: progress.interpolate({ inputRange: [0, 1], outputRange: [origin.h / frame.h, 1] }) },
    ] }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: 12, bottom: 12, justifyContent: 'space-evenly' }}>{[0, 1, 2, 3, 4].map(i => <View key={i} style={{ width: 19, height: 10, borderRadius: 6, borderWidth: 3, borderColor: '#E5FAFF', backgroundColor: '#59A4BD' }} />)}</View>
      <View accessible accessibilityLabel={next ? `손님 ${CUSTOMER_COUNT}명을 도와주면 ${ITEM_NAMES[next]}가 열려요. 지금 ${state.completed}명 완료했어요.` : '열린 물품을 자유롭게 골라 주세요.'} style={{ position: 'absolute', left: 40, right: 20, top: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {Array.from({ length: CUSTOMER_COUNT }, (_, i) => <View key={i} style={{ opacity: i < state.completed ? 1 : .4 }}><Character kind="customer" customerIndex={i} width={26} height={33} />{i < state.completed && <GameText style={{ position: 'absolute', bottom: -5, right: 0, color: '#009A87', fontSize: 18 }}>✓</GameText>}</View>)}
        <GameText style={{ fontSize: 23, color: '#148AA7' }}>→</GameText><SeaItem kind={next ?? 'seaweed'} size={34} />
      </View>
      {ITEM_KINDS.map((kind, i) => {
        const selected = state.kinds.includes(kind), locked = !available.includes(kind);
        const x = wide ? 42 + i * 140 : i === 4 ? 130 : 49 + i % 2 * 143;
        const y = wide ? 100 : 82 + Math.floor(i / 2) * 125;
        return <Pressable key={kind} testID={`choose-item-${kind}`} accessibilityRole="checkbox" accessibilityLabel={ITEM_NAMES[kind]} accessibilityHint={locked ? '손님 세 명을 완료하면 다음 물품이 열려요' : undefined} accessibilityState={{ checked: selected, disabled: locked || !ready || closing }} disabled={locked || !ready || closing} onPress={() => dispatch({ type: 'toggle-kind', kind })} style={({ pressed }) => ({ position: 'absolute', left: x, top: y, width: wide ? 125 : 110, height: wide ? 130 : 108, borderRadius: 24, borderWidth: 4, borderColor: selected || kind === justUnlocked ? '#FFD85B' : 'white', backgroundColor: selected ? '#FFFADE' : locked ? '#B6DEEEBB' : '#DDF6FF', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? .95 : 1 }], boxShadow: '0 5px 0 #158AC4' })}>
          <View style={{ opacity: locked ? .2 : 1 }}><SeaItem kind={kind} size={wide ? 90 : 76} /></View>
          {locked && <View style={{ position: 'absolute' }}><ItemLock size={wide ? 52 : 44} /></View>}
          {!locked && kind === justUnlocked && <GameText style={{ position: 'absolute', top: 0, right: 8, color: '#E8AA0D', fontSize: 24 }}>★</GameText>}
          {selected && <GameText style={{ position: 'absolute', right: 5, bottom: 0, fontSize: 29, color: '#009A87' }}>✓</GameText>}
        </Pressable>;
      })}
      <Button label="고른 물품 주문서 건네기" text="✓" x={frame.w / 2 - 45} y={wide ? 267 : 477} w={90} h={64} yellow disabled={!ready || closing || state.kinds.length === 0} onPress={() => dispatch({ type: 'start', seed: Math.floor(Math.random() * 4294967296) })} />
    </Animated.View>
  </View>;
}
