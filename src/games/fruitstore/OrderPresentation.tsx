import { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { GameText } from '@/components/GameText';
import { GlossyButton, SeaItem } from './PortraitArt';
import { describeCounts, ITEM_KINDS, ORDER_INVITE, ORDER_RETURN, ORDER_MOVE_MS, ORDER_OPEN_MS, type Counts } from './game';

/** The closed notebook travels first; the order is mounted only after its cover opens. */
export function OrderPresentation({ scene, wide, order, preview, review, onConfirm }: { scene: number; wide: boolean; order: Counts; preview: boolean; review: boolean; onConfirm: () => void }) {
  const kinds = ITEM_KINDS.filter(kind => order[kind] > 0);
  const columns = wide ? Math.max(1, kinds.length) : Math.min(3, Math.max(1, kinds.length));
  const rows = Array.from({ length: Math.ceil(kinds.length / columns) }, (_, row) => kinds.slice(row * columns, (row + 1) * columns));
  const iconSize = wide ? Math.min(130, Math.floor((444 - (columns - 1) * 16) / columns)) : kinds.length > 3 ? 72 : kinds.length === 3 ? 80 : kinds.length === 2 ? 104 : 116;
  const fontSize = Math.round(iconSize * .5);
  const frame = wide ? { x: 290, y: 159, w: 520, h: 300 } : kinds.length > 3 ? { x: 30, y: 272, w: 330, h: 300 } : { x: 30, y: 302, w: 330, h: 240 };
  const smallWidth = wide ? 200 : 165;
  const smallScale = smallWidth / frame.w;
  const customer = wide ? { x: 790, y: 440 } : { x: 210, y: 470 };
  const cashier = wide ? { x: 420, y: 405 } : { x: 80, y: 445 };
  const small = scene === ORDER_INVITE ? customer : cashier;
  const from = scene === ORDER_INVITE ? cashier : scene === ORDER_RETURN ? customer : small;
  const targetScale = scene >= 3 ? 1 : smallScale;
  const targetX = scene >= 3 ? 0 : small.x + smallWidth / 2 - (frame.x + frame.w / 2);
  const targetY = scene >= 3 ? 0 : small.y + frame.h * smallScale / 2 - (frame.y + frame.h / 2);
  const x = useRef(new Animated.Value(scene < 3 ? from.x + smallWidth / 2 - (frame.x + frame.w / 2) : targetX)).current;
  const y = useRef(new Animated.Value(scene < 3 ? from.y + frame.h * smallScale / 2 - (frame.y + frame.h / 2) : targetY)).current;
  const scale = useRef(new Animated.Value(targetScale)).current;
  const initiallyOpen = review || scene >= 4 || (preview && scene >= 3);
  const [revealed, setRevealed] = useState(initiallyOpen);
  const cover = useRef(new Animated.Value(initiallyOpen ? 1 : 0)).current;
  const coverId = useId();
  useEffect(() => {
    let disposed = false;
    let animation: Animated.CompositeAnimation | undefined;
    const move = (value: Animated.Value, toValue: number, duration: number) => Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    if (scene < 3) { setRevealed(false); cover.setValue(0); }
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (disposed) return;
      if (review || preview || reduced || scene >= 4) {
        x.setValue(targetX); y.setValue(targetY); scale.setValue(targetScale);
        cover.setValue(scene >= 3 ? 1 : 0); setRevealed(scene >= 3);
        return;
      }
      if (scene === 3) {
        setRevealed(false); cover.setValue(0);
        animation = Animated.sequence([
          // Lift the closed notebook into view, then bring it down onto the reading plane.
          Animated.parallel([move(x, 0, ORDER_MOVE_MS / 2), move(y, -90, ORDER_MOVE_MS / 2), move(scale, .84, ORDER_MOVE_MS / 2)]),
          Animated.parallel([move(y, 0, ORDER_MOVE_MS / 2), move(scale, 1, ORDER_MOVE_MS / 2)]),
          move(cover, 1, ORDER_OPEN_MS),
        ]);
        animation.start(({ finished }) => { if (finished && !disposed) setRevealed(true); });
      } else {
        animation = Animated.parallel([move(x, targetX, ORDER_MOVE_MS), move(y, targetY, ORDER_MOVE_MS), move(scale, targetScale, ORDER_MOVE_MS)]);
        animation.start();
      }
    });
    return () => { disposed = true; animation?.stop(); x.stopAnimation(); y.stopAnimation(); scale.stopAnimation(); cover.stopAnimation(); };
  }, [scene, x, y, scale, cover, targetX, targetY, targetScale, preview, review]);
  return <Animated.View testID="shell-order-paper" style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.w, height: frame.h, transform: [{ translateX: x }, { translateY: y }, { scale }], borderRadius: 28, borderWidth: 4, borderColor: 'white', backgroundColor: '#EEFCFF', paddingVertical: 20, paddingLeft: 36, paddingRight: 16, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 0 #74CFE2' }}>
    {revealed && <View testID="shell-order-contents" accessible accessibilityLabel={describeCounts(order)} style={{ gap: 10 }}>
      {rows.map((row, index) => <View key={index} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: wide ? 16 : 10 }}>
        {row.map(kind => <View key={kind} testID={`order-item-${kind}`} style={{ alignItems: 'center' }}><SeaItem kind={kind} size={iconSize} /><GameText testID={`order-quantity-${kind}`} style={{ fontSize, lineHeight: Math.ceil(fontSize * 1.1), color: '#143A9F' }}>×{order[kind]}</GameText></View>)}
      </View>)}
    </View>}
    {!revealed && <Animated.View testID="shell-order-notebook-cover" accessible accessibilityLabel="닫힌 주문 수첩" pointerEvents="none" style={{ position: 'absolute', inset: -4, borderRadius: 28, overflow: 'hidden', backfaceVisibility: 'hidden', transformOrigin: 'left center', transform: [{ perspective: 1200 }, { rotateY: cover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 520 300" preserveAspectRatio="none">
        <Defs><LinearGradient id={coverId} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#6DE6E6" /><Stop offset="1" stopColor="#138BC6" /></LinearGradient></Defs>
        <Path d="M28 3H492Q517 3 517 28V272Q517 297 492 297H28Q3 297 3 272V28Q3 3 28 3Z" fill={`url(#${coverId})`} stroke="white" strokeWidth="6" />
        <Path d="M43 10V290" stroke="#087EAA" strokeWidth="8" opacity=".4" />
        <Path d="M65 47H461M65 255H461" stroke="#BDF8F8" strokeWidth="2" opacity=".65" />
        <Path d="M63 212Q106 185 149 212T235 212T321 212T407 212T493 212" fill="none" stroke="#A5F4F3" strokeWidth="7" opacity=".7" />
        <Path d="M273 77L289 112L328 117L299 144L306 183L273 163L239 183L246 144L217 117L257 112Z" fill="#FFE49A" stroke="white" strokeWidth="5" strokeLinejoin="round" />
        <Circle cx="437" cy="86" r="12" fill="none" stroke="#BDF8FF" strokeWidth="3" /><Circle cx="460" cy="111" r="5" fill="#BDF8FF" />
      </Svg>
    </Animated.View>}
    <View pointerEvents="none" style={{ position: 'absolute', left: 7, top: 0, bottom: 0, justifyContent: 'space-evenly' }}>
      {[0, 1, 2, 3, 4].map(ring => <View key={ring} style={{ width: 21, height: 10, borderRadius: 6, borderWidth: 3, borderColor: '#E5FAFF', backgroundColor: '#59A4BD', boxShadow: '0 2px 0 #15769B' }} />)}
    </View>
    {review && <Pressable accessibilityRole="button" accessibilityLabel={`${describeCounts(order)} 주문 확인`} onPress={onConfirm} style={{ position: 'absolute', left: (frame.w - 64) / 2, top: frame.h + 12, width: 64, height: 52 }}><GlossyButton width={64} height={52} /><GameText style={{ position: 'absolute', width: 64, textAlign: 'center', fontSize: 33, color: 'white', top: 2 }}>✓</GameText></Pressable>}
  </Animated.View>;
}
