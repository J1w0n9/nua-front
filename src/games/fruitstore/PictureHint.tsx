import { ITEM_KINDS, ITEMS_PER_KIND, type ItemKind } from './game';
import { View, type ViewStyle } from 'react-native';
import { GameBubble } from '@/components/GameBubble';
import { GameText } from '@/components/GameText';
import { BasketArt, Character, SeaItem } from './PortraitArt';

export function PictureHint({ mode, compact = false, style, kinds }: { mode: 'combine' | 'checkout' | 'deliver'; compact?: boolean; style: ViewStyle; kinds: readonly ItemKind[] }) {
  const kind = kinds[0];
  const firstId = ITEM_KINDS.indexOf(kind) * ITEMS_PER_KIND;
  const secondKind = kinds[1] ?? kind;
  const secondId = ITEM_KINDS.indexOf(secondKind) * ITEMS_PER_KIND + 1;
  const size = compact ? 26 : 45;
  const symbol = (value: string) => <GameText style={{ fontSize: compact ? 24 : 35, color: '#168DB5' }}>{value}</GameText>;
  const basket = (items: number[]) => <View style={{ width: size * 1.5, height: size * 1.5 * 94 / 130 }}><View style={{ width: 130, height: 94, transformOrigin: 'top left', transform: [{ scale: size * 1.5 / 130 }] }}><BasketArt count={items.length} items={items} showCount={false} /></View></View>;
  const label = mode === 'combine' ? '물고기를 봉지로 바로 옮기거나, 모래 위에서 함께 모아 담아요. 하나씩 끌면 따로 옮길 수 있어요.' : mode === 'checkout' ? '다 담았으면 봉지 옆 체크를 눌러요.' : '봉지를 손님에게 건네주세요.';
  return <GameBubble label={label} style={style}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 4 : 10 }}>
      {mode === 'combine' ? <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, padding: 3, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#E2C477', backgroundColor: '#FFF0C5' }}><SeaItem kind={kind} size={size} />{symbol('+')}<SeaItem kind={secondKind} size={size} /></View>{symbol('→')}{basket([firstId, secondId])}</> : <>{basket(kinds.map(kind => ITEM_KINDS.indexOf(kind) * ITEMS_PER_KIND))}{symbol('→')}{mode === 'checkout' ? symbol('✓') : <Character kind="customer" width={size * 1.5} height={size * 1.6} />}</>}
    </View>
  </GameBubble>;
}
