import { View } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { GameText } from '@/components/GameText';
import { ITEM_NAMES, newlyUnlockedKind } from './game';
import { Character, SeaItem } from './PortraitArt';

export function ItemLock({ size = 48 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Path d="M19 29V20a13 13 0 0 1 26 0v9" fill="none" stroke="white" strokeWidth={12} />
    <Path d="M19 29V20a13 13 0 0 1 26 0v9" fill="none" stroke="#559BC4" strokeWidth={6} />
    <Rect x={10} y={25} width={44} height={34} rx={12} fill="#FFE082" stroke="white" strokeWidth={4} />
    <Circle cx={32} cy={40} r={5} fill="#B27C32" /><Path d="M32 42v7" stroke="#B27C32" strokeWidth={5} strokeLinecap="round" />
  </Svg>;
}

export function UnlockReward({ totalServed, size = 100 }: { totalServed: number; size?: number }) {
  const kind = newlyUnlockedKind(totalServed);
  return <View testID="aquarium-unlock-reward" accessibilityLabel={kind ? `${ITEM_NAMES[kind]} 열렸어요` : '손님 세 명 완료'} style={{ alignItems: 'center', flexDirection: 'row', gap: 16 }}>
    <Character kind="cashier" width={size * .8} height={size} />
    {kind && <><GameText style={{ color: '#F6B51C', fontSize: 30 }}>★</GameText><SeaItem kind={kind} size={size} /><GameText style={{ color: '#18B899', fontSize: 30 }}>✓</GameText></>}
  </View>;
}
