import { useEffect, useId, useRef, useState } from 'react';
import { Animated, AppState, Easing, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { GameText as Text } from '@/components/GameText';
import { ART, Character, SeaItem } from './PortraitArt';
import { ITEM_KINDS } from './game';
import { useReducedMotion } from './GameMotion';

export const ENDING_ROLL_MS = 65000;
const STORY = [
  '아주 작은 손길이\n바다에 닿았어.',
  '하나를 살펴보고,\n둘을 모아 주었지.',
  '많으면 나누고,\n모자라면 합쳤어.',
  '가끔 헷갈려도\n다시 해 보았지.',
  '그럴 때마다\n친구들이 웃었어.',
  '이 바다를 채운 건\n바로 너야.',
  '오늘의 모험은 여기까지.\n다음에도 함께 놀자.',
];

function EndingButton({ label, children, onPress, primary = false }: { label: string; children: string; onPress: () => void; primary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.button, primary && styles.primaryButton, { opacity: pressed ? .65 : 1 }]}>
    <Text style={[styles.buttonText, primary && { color: '#06283A' }]}>{children}</Text>
  </Pressable>;
}

/** Original underwater epilogue. Progress survives pauses and layout changes. */
export function AquariumEnding({ onHome, onReplay }: { onHome: () => void; onReplay: () => void }) {
  const { width } = useWindowDimensions();
  const fadeId = useId();
  const small = width < 600;
  const reduced = useReducedMotion(null);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const fraction = useRef(0);
  const ready = viewportHeight > 0 && contentHeight > 0;
  useEffect(() => {
    const sub = AppState.addEventListener('change', value => setActive(value === 'active'));
    const listener = progress.addListener(({ value }) => { fraction.current = value; });
    return () => { sub.remove(); progress.removeListener(listener); };
  }, [progress]);
  useEffect(() => {
    if (!ready || reduced !== false || paused || !active || finished) return;
    let current = true;
    const animation = Animated.timing(progress, { toValue: 1, duration: ENDING_ROLL_MS * (1 - fraction.current), easing: Easing.linear, useNativeDriver: true });
    animation.start(({ finished: completed }) => { if (current && completed) setFinished(true); });
    return () => { current = false; animation.stop(); };
  }, [ready, reduced, paused, active, finished, progress]);

  const story = <View onLayout={event => setContentHeight(event.nativeEvent.layout.height)} style={[styles.story, { paddingHorizontal: small ? 28 : 60 }]} testID="aquarium-ending-story">
    <Image source={ART.logo} resizeMode="contain" style={{ width: small ? 126 : 164, height: small ? 72 : 94, alignSelf: 'center' }} />
    <Text style={styles.eyebrow}>꼬마 수족관</Text>
    <Text style={[styles.title, { fontSize: small ? 30 : 42 }]}>너와 함께 만든 바다</Text>
    <View style={styles.rule} />
    {STORY.map((line, i) => <View key={line} style={{ marginBottom: small ? 68 : 78 }}>
      <Text style={[styles.storyLine, { color: i % 2 === 0 ? '#8CE9E0' : '#E6DEA2', fontSize: small ? 23 : 30, lineHeight: small ? 38 : 48 }]}>{line}</Text>
    </View>)}
    <View style={styles.rule} />
    <Text style={styles.creditLabel}>오늘의 주인공</Text><Text style={styles.creditName}>바로 너</Text>
    <Text style={styles.creditLabel}>함께한 친구들</Text><Text style={styles.creditName}>상어와 바다 친구들</Text>
    <View style={styles.friends}>{ITEM_KINDS.map(kind => <SeaItem key={kind} kind={kind} size={small ? 42 : 58} />)}</View>
    <Text style={styles.creditLabel}>만든 사람들</Text><Text style={styles.creditName}>능지떡상</Text>
    <Text style={[styles.storyLine, { color: '#F5E9CB', fontSize: small ? 25 : 32, lineHeight: 44, marginTop: 50 }]}>함께해 줘서 고마워.</Text>
  </View>;

  return <View testID="aquarium-ending" style={styles.root} onLayout={event => setViewportHeight(event.nativeEvent.layout.height)}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.glow, { left: '-20%', top: '-30%' }]} /><View style={[styles.glow, { right: '-30%', bottom: '-45%', opacity: .25 }]} />
      {Array.from({ length: 28 }, (_, i) => <View key={i} style={[styles.spark, { left: `${(i * 37 + 5) % 100}%`, top: `${(i * 29 + 7) % 100}%`, width: i % 4 === 0 ? 4 : 2, height: i % 4 === 0 ? 4 : 2, opacity: .15 + (i % 4) * .1 }]} />)}
    </View>
    {finished ? <ScrollView testID="aquarium-ending-complete" style={{ flex: 1 }} contentContainerStyle={styles.endCard}>
      <Text style={styles.eyebrow}>꼬마 수족관</Text>
      <Text accessibilityRole="header" style={[styles.title, { fontSize: small ? 30 : 42 }]}>너의 바다가 반짝여.</Text>
      <View style={{ marginVertical: 16 }}><Character kind="customer" width={small ? 165 : 210} height={small ? 200 : 250} /></View>
      <View style={styles.friends}>{ITEM_KINDS.map(kind => <SeaItem key={kind} kind={kind} size={small ? 42 : 54} />)}</View>
      <Text style={[styles.storyLine, { fontSize: 21, color: '#D4EBE7', marginVertical: 20 }]}>다음에도 함께 놀자!</Text>
      <View style={styles.actions}>
        <EndingButton label="꼬마 수족관 첫 단계부터 다시 시작" onPress={onReplay}>처음부터</EndingButton>
        <EndingButton label="엔딩에서 수족관 홈으로 돌아가기" primary onPress={onHome}>홈으로</EndingButton>
      </View>
    </ScrollView> : <>
      {reduced === true ? <ScrollView testID="aquarium-ending-static" style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 100, paddingBottom: 110 }}>{story}</ScrollView> : <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Animated.View testID="aquarium-ending-roll" style={{ position: 'absolute', width: '100%', transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [viewportHeight, -contentHeight] }) }] }}>{story}</Animated.View>
      </View>}
      {reduced === false && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {[false, true].map(bottom => <Svg key={String(bottom)} width="100%" height={100} style={{ position: 'absolute', ...(bottom ? { bottom: 0 } : { top: 0 }) }}>
          <Defs><LinearGradient id={`${fadeId}-${bottom}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#03141F" stopOpacity={bottom ? 0 : 1} /><Stop offset="1" stopColor="#03141F" stopOpacity={bottom ? 1 : 0} /></LinearGradient></Defs>
          <Rect width="100%" height="100%" fill={`url(#${fadeId}-${bottom})`} />
        </Svg>)}
      </View>}
      <View style={styles.toolbar}>
        {reduced === false && <EndingButton label={paused ? '엔딩 이어 보기' : '엔딩 잠시 멈추기'} onPress={() => setPaused(value => !value)}>{paused ? '▶' : 'Ⅱ'}</EndingButton>}
        <EndingButton label="엔딩 건너뛰고 완료 화면 보기" onPress={() => setFinished(true)}>{reduced ? '다 읽었어요' : '건너뛰기'}</EndingButton>
      </View>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', backgroundColor: '#03141F', overflow: 'hidden' },
  glow: { position: 'absolute', width: '110%', aspectRatio: 1, borderRadius: 2000, backgroundColor: '#11424A', opacity: .3 },
  spark: { position: 'absolute', borderRadius: 4, backgroundColor: '#A4ECE5' },
  story: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingTop: 20, paddingBottom: 60 },
  eyebrow: { color: '#8CB9BF', fontSize: 16, letterSpacing: 5, textAlign: 'center', marginTop: 24, marginBottom: 16 },
  title: { color: '#FFF1CC', textAlign: 'center', lineHeight: 54 },
  rule: { width: 34, height: 2, backgroundColor: '#628C8B', alignSelf: 'center', marginVertical: 64 },
  storyLine: { textAlign: 'center' },
  creditLabel: { color: '#7B9FA8', fontSize: 17, textAlign: 'center', marginTop: 38, marginBottom: 12 },
  creditName: { color: '#EDF6EF', fontSize: 26, textAlign: 'center' },
  friends: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 18 },
  toolbar: { position: 'absolute', right: 20, top: 20, flexDirection: 'row', gap: 10 },
  button: { minWidth: 58, minHeight: 48, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 28, borderWidth: 1, borderColor: '#69979E', backgroundColor: '#092532', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#D8EFED', fontSize: 18 },
  primaryButton: { backgroundColor: '#A8EBDF', borderColor: '#A8EBDF' },
  endCard: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 24 },
  actions: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 12 },
});
