import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, View } from 'react-native';
import { GameText } from '@/components/GameText';
import { GlossyButton, ItemCounts, ShellPack } from './PortraitArt';
import { describeCounts, orderItems, type Counts } from './game';

/** One card, one coordinate system: hand → counter → centered order. */
export function OrderPresentation({ scene, wide, order, preview, review, onConfirm }: { scene: number; wide: boolean; order: Counts; preview: boolean; review: boolean; onConfirm: () => void }) {
  const frame = wide ? { x: 290, y: 159, w: 520, h: 300 } : { x: 30, y: 302, w: 330, h: 240 };
  const smallWidth = wide ? 200 : 165;
  const smallScale = smallWidth / frame.w;
  const small = wide ? (scene === 1 ? { x: 790, y: 440 } : { x: 420, y: 405 }) : (scene === 1 ? { x: 210, y: 470 } : { x: 80, y: 445 });
  const targetScale = scene >= 3 ? 1 : smallScale;
  const targetX = scene >= 3 ? 0 : small.x + smallWidth / 2 - (frame.x + frame.w / 2);
  const targetY = scene >= 3 ? 0 : small.y + frame.h * smallScale / 2 - (frame.y + frame.h / 2);
  const x = useRef(new Animated.Value(targetX)).current;
  const y = useRef(new Animated.Value(targetY)).current;
  const scale = useRef(new Animated.Value(targetScale)).current;
  useEffect(() => {
    let disposed = false;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (disposed) return;
      const animate = (value: Animated.Value, toValue: number) => Animated.timing(value, { toValue, duration: preview || reduced ? 0 : 700, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
      Animated.parallel([animate(x, targetX), animate(y, targetY), animate(scale, targetScale)]).start();
    });
    return () => { disposed = true; x.stopAnimation(); y.stopAnimation(); scale.stopAnimation(); };
  }, [x, y, scale, targetX, targetY, targetScale, preview]);
  const items = orderItems(order);
  return <Animated.View testID="shell-order-paper" style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.w, height: frame.h, transform: [{ translateX: x }, { translateY: y }, { scale }], borderRadius: 28, borderWidth: 4, borderColor: 'white', backgroundColor: '#EEFCFF', padding: 20, alignItems: 'center', gap: 16, boxShadow: '0 6px 0 #74CFE2' }}>
    <View accessible accessibilityLabel={describeCounts(order)}><ItemCounts counts={order} size={48} /></View>
    <ShellPack count={items.length} items={items} width={frame.w - 50} height={wide ? 105 : 80} separated />
    {review && <Pressable accessibilityRole="button" accessibilityLabel={`${describeCounts(order)} 주문 확인`} onPress={onConfirm} style={{ position: 'absolute', right: 18, bottom: 12, width: 64, height: 52 }}><GlossyButton width={64} height={52} /><GameText style={{ position: 'absolute', width: 64, textAlign: 'center', fontSize: 33, color: 'white', top: 2 }}>✓</GameText></Pressable>}
  </Animated.View>;
}
