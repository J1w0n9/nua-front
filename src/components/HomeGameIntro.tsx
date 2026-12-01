import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Pressable, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { GameCharacter } from './GameCharacter';
import { GameText } from './GameText';
import { GameBubble } from './GameBubble';
import { BasketArt, SeaItem, Shell } from '@/games/fruitstore/PortraitArt';
import { ITEMS_PER_KIND } from '@/games/fruitstore/game';
import { FlowerRequest, ItemArt } from '@/games/daiso/ResultArt';
import type { Game } from '@/games/types';
import { BUBBLE_EXIT_MS, BUBBLE_EXIT_SPREAD } from '@/stage';

const SLIDE_MS = 2000;
const LABELS: Record<string, string> = {
  repairman: '조각을 맞춰 물건을 고쳐요',
  mart: '글자 조각으로 상품 이름을 만들어요',
  fruitstore: '주문한 종류와 개수만큼 물봉지에 담아요',
  daiso: '친구에게 필요한 물건을 골라요',
};

function Arrow({ size = 36 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 40 40"><Path d="M7 20H32M23 10L33 20L23 30" fill="none" stroke="#168FBF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

/** Small picture stories explain each activity without adding reading instructions. */
function ActivityPicture({ game }: { game: string }) {
  if (game === 'repairman') return <>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ width: 48, height: 96, overflow: 'hidden', transform: [{ rotate: '-12deg' }] }}><Shell size={96} /></View>
      <View style={{ width: 48, height: 96, overflow: 'hidden', transform: [{ rotate: '12deg' }] }}><View style={{ marginLeft: -48 }}><Shell size={96} /></View></View>
    </View>
    <Arrow /><Shell size={108} />
  </>;
  if (game === 'mart') return <>
    <View style={{ flexDirection: 'row', gap: 6 }}>{['ㅂ', 'ㅏ'].map(letter => <View key={letter} style={{ width: 52, height: 66, borderRadius: 16, backgroundColor: '#D3F5FF', alignItems: 'center', justifyContent: 'center' }}><GameText style={{ color: '#14639C', fontSize: 42 }}>{letter}</GameText></View>)}</View>
    <Arrow /><GameText style={{ fontSize: 94, color: '#14639C' }}>바</GameText>
  </>;
  if (game === 'fruitstore') return <>
    <View style={{ flexDirection: 'row' }}><SeaItem kind="clownfish" size={52} /><SeaItem kind="fish" size={52} /></View>
    <Arrow /><BasketArt count={2} items={[2 * ITEMS_PER_KIND, 3 * ITEMS_PER_KIND]} width={118} height={90} showCount={false} />
  </>;
  return <><ItemArt item="bucket" size={96} water /><Arrow /><FlowerRequest /></>;
}

export function HomeGameIntro({ games, onFinish }: { games: readonly Game[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const entrance = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();
  const portrait = height > width;
  const scale = Math.min(width / (portrait ? 390 : 1000), height / (portrait ? 780 : 640), 1.3);
  const game = games[index];
  // Keep the remaining visible time when the app is backgrounded or the route loses focus.
  const remaining = useRef(SLIDE_MS + BUBBLE_EXIT_MS + BUBBLE_EXIT_SPREAD);

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!active || !focused) return;
    const started = Date.now();
    let completed = false;
    const timeout = setTimeout(() => {
      completed = true;
      if (index === games.length - 1) onFinish();
      else {
        remaining.current = SLIDE_MS;
        setIndex(current => current + 1);
      }
    }, remaining.current);
    return () => {
      clearTimeout(timeout);
      // A completed slide resets the clock for the next one; only pause subtracts time.
      if (!completed) remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [active, focused, index, games.length, onFinish]);

  useEffect(() => {
    entrance.setValue(reduced ? 1 : 0);
    const animation = Animated.timing(entrance, { toValue: 1, duration: reduced ? 0 : 260, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [index, reduced, entrance]);

  if (!game) return null;
  const Icon = game.icon;
  return <View testID="home-game-intro" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
    <Animated.View testID={`home-intro-${game.id}`} style={{ width: (portrait ? 350 : 860) * scale, alignItems: 'center', paddingTop: 50 * scale, opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <View style={{ flexDirection: portrait ? 'column' : 'row', alignItems: 'center', gap: 24 * scale }}>
        <GameCharacter game={game.id} width={(portrait ? 160 : 235) * scale} height={(portrait ? 195 : 300) * scale} />
        <View style={{ alignItems: 'center', gap: 20 * scale }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * scale }}>
            {Icon && <Icon width={48 * scale} height={48 * scale} />}
            <GameText style={{ color: 'white', fontSize: 36 * scale, textShadowColor: '#0064AB', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 2 }}>{game.title}</GameText>
          </View>
          <GameBubble label={LABELS[game.id] || game.title} tail="bottom" style={{ width: (portrait ? 340 : 460) * scale, height: 180 * scale, borderRadius: 36 * scale }}>
            <View style={{ width: 340, height: 140, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', transform: [{ scale: (portrait ? .9 : 1.15) * scale }] }}><ActivityPicture game={game.id} /></View>
          </GameBubble>
        </View>
      </View>
      <View accessible accessibilityLabel={`게임 소개 ${index + 1}/${games.length}`} style={{ flexDirection: 'row', gap: 12 * scale, marginTop: 32 * scale }}>
        {games.map((item, position) => <View key={item.id} style={{ width: 12 * scale, height: 12 * scale, borderRadius: 8, backgroundColor: position === index ? '#FFE276' : '#FFFFFF70', borderWidth: 2, borderColor: 'white' }} />)}
      </View>
    </Animated.View>
    <Pressable accessibilityRole="button" accessibilityLabel="소개 건너뛰고 게임 선택" onPress={onFinish} style={({ pressed }) => ({ position: 'absolute', right: 20, top: 16, width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 32, borderWidth: 3, borderColor: 'white', backgroundColor: pressed ? '#98F5FF' : '#E4FCFF' })}>
      <Arrow />
    </Pressable>
  </View>;
}
