import { View, type ViewStyle } from 'react-native';
import { GameBubble } from '@/components/GameBubble';
import { GameText } from '@/components/GameText';
import { BasketArt, Character, SeaItem } from './PortraitArt';

export function PictureHint({ mode, compact = false, style }: { mode: 'combine' | 'checkout' | 'deliver'; compact?: boolean; style: ViewStyle }) {
  const size = compact ? 26 : 45;
  const symbol = (value: string) => <GameText style={{ fontSize: compact ? 24 : 35, color: '#168DB5' }}>{value}</GameText>;
  const basket = (items: number[]) => <View style={{ width: size * 1.5, height: size * 1.5 * 94 / 130 }}><View style={{ width: 130, height: 94, transformOrigin: 'top left', transform: [{ scale: size * 1.5 / 130 }] }}><BasketArt count={items.length} items={items} showCount={false} /></View></View>;
  const label = mode === 'combine' ? '같은 종류끼리 모래 위에서 합친 다음 바구니에 담아요. 하나씩 끌면 따로 옮길 수 있어요.' : mode === 'checkout' ? '다 담았으면 바구니 옆 체크를 눌러요.' : '바구니를 손님에게 건네주세요.';
  return <GameBubble label={label} style={style}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 4 : 10 }}>
      {mode === 'combine' ? <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, padding: 3, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#E2C477', backgroundColor: '#FFF0C5' }}><SeaItem kind="shell" size={size} />{symbol('+')}<SeaItem kind="shell" size={size} /></View>{symbol('→')}{basket([0, 1])}</> : <>{basket([0, 6, 12])}{symbol('→')}{mode === 'checkout' ? symbol('✓') : <Character kind="customer" width={size * 1.5} height={size * 1.6} />}</>}
    </View>
  </GameBubble>;
}
