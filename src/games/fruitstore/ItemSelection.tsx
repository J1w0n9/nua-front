import { OceanLife } from './OceanLife';
import { Image, Pressable, View } from 'react-native';
import { GameBubble } from '@/components/GameBubble';
import { GameText } from '@/components/GameText';
import { CUSTOMER_COUNT, ITEM_KINDS, ITEM_NAMES, newlyUnlockedKind, unlockedKinds, type Action, type State } from './game';
import { ART, Character, SeaItem } from './PortraitArt';
import { Button } from './Scene';
import { ItemLock } from './UnlockReward';

export function ItemSelection({ state, wide, dispatch, onExit }: { state: State; wide: boolean; dispatch: (action: Action) => void; onExit: () => void }) {
  const width = wide ? 1100 : 390, height = wide ? 619 : 844;
  const available = unlockedKinds(state.totalServed);
  const next = ITEM_KINDS[available.length];
  const justUnlocked = newlyUnlockedKind(state.totalServed);
  return <View testID="shell-item-selection" style={{ width, height }}>
    {!wide && <Image source={ART.ocean} resizeMode="cover" style={{ position: 'absolute', width, height }} />}
    <OceanLife width={width} height={height} />
    <Button label="게임 선택으로 돌아가기" text="‹" x={10} y={28} w={54} h={54} onPress={onExit} />
    <GameBubble label={next ? `손님 ${CUSTOMER_COUNT}명을 도와주면 ${ITEM_NAMES[next]}가 열려요. 지금 ${state.completed}명 완료했어요.` : '열린 물품을 자유롭게 골라 주세요.'} tail="bottom" style={{ position: 'absolute', left: width / 2 - 145, top: 100, width: 290, height: 85 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {Array.from({ length: CUSTOMER_COUNT }, (_, i) => <View key={i} style={{ opacity: i < state.completed ? 1 : .4 }}><Character kind="customer" customerIndex={i} width={35} height={43} />{i < state.completed && <GameText style={{ position: 'absolute', bottom: -6, right: 0, color: '#009A87', fontSize: 21 }}>✓</GameText>}</View>)}
        <GameText style={{ fontSize: 28, color: '#148AA7' }}>→</GameText><SeaItem kind={next ?? 'seaweed'} size={45} />{!next && <GameText style={{ color: '#009A87', fontSize: 24 }}>✓</GameText>}
      </View>
    </GameBubble>
    {ITEM_KINDS.map((kind, i) => {
      const selected = state.kinds.includes(kind);
      const locked = !available.includes(kind);
      const x = wide ? 115 + i * 180 : i === 4 ? 132 : 42 + i % 2 * 182;
      const y = wide ? 260 : 215 + Math.floor(i / 2) * 145;
      return <Pressable key={kind} testID={`choose-item-${kind}`} accessibilityRole="checkbox" accessibilityLabel={ITEM_NAMES[kind]} accessibilityHint={locked ? '손님 세 명을 완료하면 다음 물품이 열려요' : undefined} accessibilityState={{ checked: selected, disabled: locked }} disabled={locked} onPress={() => dispatch({ type: 'toggle-kind', kind })} style={({ pressed }) => ({ position: 'absolute', left: x, top: y, width: wide ? 150 : 125, height: wide ? 155 : 120, borderRadius: 30, borderWidth: 4, borderColor: selected || kind === justUnlocked ? '#FFD85B' : 'white', backgroundColor: selected ? '#FFFADE' : locked ? '#B6DEEEBB' : '#ECFCFFE8', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? .95 : 1 }], boxShadow: '0 6px 0 #158AC4' })}>
        <View style={{ opacity: locked ? .2 : 1 }}><SeaItem kind={kind} size={wide ? 100 : 78} /></View>
        {locked && <View style={{ position: 'absolute' }}><ItemLock size={wide ? 60 : 48} /></View>}
        {!locked && kind === justUnlocked && <GameText style={{ position: 'absolute', top: 0, right: 8, color: '#E8AA0D', fontSize: 26 }}>★</GameText>}
        {selected && <GameText style={{ position: 'absolute', right: 6, bottom: 0, fontSize: 32, color: '#009A87' }}>✓</GameText>}
      </Pressable>;
    })}
    <Button label="고른 물품으로 가게 시작" text="✓" x={width / 2 - 55} y={wide ? 480 : 705} w={110} h={70} yellow disabled={state.kinds.length === 0} onPress={() => dispatch({ type: 'start', seed: Math.floor(Math.random() * 4294967296) })} />
  </View>;
}
