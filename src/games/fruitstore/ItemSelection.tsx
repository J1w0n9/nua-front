import { OceanLife } from './OceanLife';
import { Image, Pressable, View } from 'react-native';
import { GameBubble } from '@/components/GameBubble';
import { GameText } from '@/components/GameText';
import { ITEM_KINDS, ITEM_NAMES, type Action, type State } from './game';
import { ART, SeaItem } from './PortraitArt';
import { Button } from './Scene';

export function ItemSelection({ state, wide, dispatch, onExit }: { state: State; wide: boolean; dispatch: (action: Action) => void; onExit: () => void }) {
  const width = wide ? 1100 : 390, height = wide ? 619 : 844;
  return <View testID="shell-item-selection" style={{ width, height }}>
    {!wide && <Image source={ART.ocean} resizeMode="cover" style={{ position: 'absolute', width, height }} />}
    <OceanLife width={width} height={height} />
    <Button label="게임 선택으로 돌아가기" text="‹" x={10} y={28} w={54} h={54} onPress={onExit} />
    <GameBubble label="손님이 주문할 물품을 골라 주세요. 여러 종류를 골라도 돼요." tail="bottom" style={{ position: 'absolute', left: width / 2 - 110, top: 100, width: 220, height: 70 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}><GameText style={{ fontSize: 32, color: '#148AA7' }}>☝</GameText><SeaItem kind="fish" size={45} /><GameText style={{ fontSize: 32, color: '#148AA7' }}>✓</GameText></View>
    </GameBubble>
    {ITEM_KINDS.map((kind, i) => {
      const selected = state.kinds.includes(kind);
      const x = wide ? 115 + i * 180 : i === 4 ? 132 : 42 + i % 2 * 182;
      const y = wide ? 260 : 215 + Math.floor(i / 2) * 145;
      return <Pressable key={kind} testID={`choose-item-${kind}`} accessibilityRole="checkbox" accessibilityLabel={ITEM_NAMES[kind]} accessibilityState={{ checked: selected }} onPress={() => dispatch({ type: 'toggle-kind', kind })} style={({ pressed }) => ({ position: 'absolute', left: x, top: y, width: wide ? 150 : 125, height: wide ? 155 : 120, borderRadius: 30, borderWidth: 4, borderColor: selected ? '#FFD85B' : 'white', backgroundColor: selected ? '#FFFADE' : '#ECFCFFE8', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? .95 : 1 }], boxShadow: '0 6px 0 #158AC4' })}>
        <SeaItem kind={kind} size={wide ? 100 : 78} />
        {selected && <GameText style={{ position: 'absolute', right: 6, bottom: 0, fontSize: 32, color: '#009A87' }}>✓</GameText>}
      </Pressable>;
    })}
    <Button label="고른 물품으로 가게 시작" text="✓" x={width / 2 - 55} y={wide ? 480 : 705} w={110} h={70} yellow disabled={state.kinds.length === 0} onPress={() => dispatch({ type: 'start', seed: Math.floor(Math.random() * 4294967296) })} />
  </View>;
}
