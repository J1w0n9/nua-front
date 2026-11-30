import { useState } from 'react';
import { Image, Pressable, Text, View, type ViewStyle } from 'react-native';
import { availablePack, CUSTOMER_COUNT, isShelf, isSuccess, orderSize, type Action, type State } from './game';
import { Button, DraggablePack, Header } from './Scene';
import { BasketArt, Character, Coin, CounterArt, Register, ShelfArt, Shell, ShellPack } from './PortraitArt';
import { OrderFeedback } from './OrderFeedback';
import { containsPoint } from './interaction';
import { WEB_STAGE, WEB_BASKET, WEB_FLOOR, WEB_FLOOR_SLOTS, WEB_PACKS, WEB_SHELF, webFloorSlotAt } from './webLayout';

const at = (x: number, y: number, width?: number, height?: number): ViewStyle => ({ position: 'absolute', left: x, top: y, width, height });
const panel: ViewStyle = { backgroundColor: '#EEFCFFF0', borderWidth: 3, borderColor: 'white', borderRadius: 28, alignItems: 'center', justifyContent: 'center' };
const label = { color: '#154E91', fontSize: 22, fontWeight: '800' as const };

type Props = { state: State; scale: number; preview: boolean; dispatch: (action: Action) => void; onExit: () => void; onOrder: () => void };

export function WebFruitStoreBoard({ state, scale, preview, dispatch, onExit, onOrder }: Props) {
  const [chosenSlot, setChosenSlot] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const chosen = chosenSlot !== null && state.floor[chosenSlot].length ? chosenSlot : null;
  const count = state.selected.length;
  const target = orderSize(state);
  const scene = state.screen;
  const correction = scene === 15 || scene === 19;
  const success = isSuccess(scene) || scene === 23;
  const advance = () => dispatch({ type: 'advance', fromScreen: scene });
  const drag = (quantity: number) => setDragging(quantity > 0);
  return <View testID={`fruitstore-screen-${scene + 1}`} style={{ ...WEB_STAGE, overflow: 'hidden' }}>
    <Image source={require('../../assets/design/bg/ocean.png')} resizeMode="cover" style={{ position: 'absolute', ...WEB_STAGE }} />
    <Header state={state} onExit={onExit} />
    <Text style={[at(435, 35, 280, 42), label, { color: 'white', textAlign: 'center', fontSize: 30 }]}>조개 상점</Text>
    {isShelf(scene) ? <>
      <Pressable accessibilityRole="button" accessibilityLabel="주문서 다시 보기" onPress={onOrder} style={[at(885, 27, 180, 60), panel, { flexDirection: 'row', gap: 12 }]}><Shell size={43} /><Text style={label}>×{target}</Text></Pressable>
      <Text style={[at(70, 120, 280, 32), label, { color: 'white', textAlign: 'center' }]}>조개를 골라요</Text>
      <View pointerEvents="none" style={at(WEB_SHELF.x, WEB_SHELF.y)}><ShelfArt /></View>
      <View pointerEvents="none" testID="shell-web-floor" style={[at(WEB_FLOOR.x, WEB_FLOOR.y, WEB_FLOOR.w, WEB_FLOOR.h), { borderRadius: 30, backgroundColor: dragging ? '#FFF0C3' : '#FFE7AE', borderWidth: 3, borderStyle: 'dashed', borderColor: 'white' }]} />
      <Text style={[at(418, 174, 350, 52), label, { color: 'white', textAlign: 'center', fontSize: 19 }]}>모래 위에서 합쳐서{'\n'}바구니로 옮겨 주세요</Text>
      {WEB_FLOOR_SLOTS.map((slot, i) => <View testID={`shell-web-floor-${i}`} key={i} pointerEvents="none" style={[at(slot.x, slot.y, slot.w, slot.h), { borderRadius: 18, backgroundColor: '#FFF8D677' }]} />)}
      <View pointerEvents="none" style={at(910, 178)}><Character kind="cashier" width={160} height={160} /></View>
      <View pointerEvents="none" style={at(805, 430)}><CounterArt width={280} height={105} /></View>
      <View pointerEvents="none" style={at(1005, 377)}><Register /></View>
      {count > 0 ? <DraggablePack rect={WEB_BASKET} label={`바구니 조개 ${count}개 꺼내기`} count={count} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { const slot = webFloorSlotAt(x, y); if (slot !== null) { dispatch({ type: 'unbasket', slot }); setChosenSlot(slot); } }}><BasketArt count={count} width={160} height={116} /></DraggablePack> : <View testID="empty-shell-basket" style={at(WEB_BASKET.x, WEB_BASKET.y, WEB_BASKET.w, WEB_BASKET.h)}><BasketArt count={0} width={160} height={116} /></View>}
      {state.floor.map((group, index) => group.length > 0 && <DraggablePack key={`floor-${index}`} rect={WEB_FLOOR_SLOTS[index]} separated count={group.length} label={`바닥 조개 묶음 ${index + 1}, ${group.length}개 선택`} scale={scale} selected={chosen === index} onDrag={drag} onTap={() => setChosenSlot(chosen === index ? null : index)} onDrop={(x, y) => {
        if (containsPoint(WEB_BASKET, x, y)) { dispatch({ type: 'basket-floor', slot: index }); setChosenSlot(null); }
        else if (containsPoint(WEB_SHELF, x, y)) { dispatch({ type: 'return-floor', slot: index }); setChosenSlot(null); }
        else { const slot = webFloorSlotAt(x, y); if (slot !== null && slot !== index) { dispatch({ type: 'move-floor', from: index, to: slot }); setChosenSlot(slot); } }
      }} />)}
      {chosen !== null && <Pressable accessibilityRole="button" accessibilityLabel="선택한 바닥 묶음에서 조개 하나 떼기" disabled={state.floor[chosen].length < 2 || !state.floor.some(group => group.length === 0)} onPress={() => dispatch({ type: 'split-floor', slot: chosen })} style={[at(480, 445, 220, 50), panel, { opacity: state.floor[chosen].length < 2 || !state.floor.some(group => !group.length) ? .4 : 1 }]}><Text style={label}>✂ 하나 떼기</Text></Pressable>}
      <Text style={[at(40, 515, 730, 40), label, { fontSize: 17, textAlign: 'center' }]}>진열대 → 모래 위에서 조합 → 바구니</Text>
      <Button label="계산대로 이동" text="계산대로 ❯" x={810} y={550} w={250} h={76} disabled={count === 0} onPress={() => dispatch({ type: 'counter' })} />
      {WEB_PACKS.map((slot, index) => { const remaining = availablePack(state, index).length; return remaining > 0 && <DraggablePack key={`pack-${index}`} rect={slot} label={`조개 묶음 ${index + 1}, ${remaining}개 바닥에 놓기`} count={remaining} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { const floor = webFloorSlotAt(x, y); if (floor !== null) { dispatch({ type: 'stage-pack', pack: index, slot: floor }); setChosenSlot(floor); } }} />; })}
    </> : <>
      <View pointerEvents="none" style={at(80, 195)}><Character kind="cashier" width={270} height={265} /></View>
      <View pointerEvents="none" style={at(55, 430)}><CounterArt width={360} height={135} /></View>
      <View pointerEvents="none" style={at(80, 377)}><Register /></View>
      <View pointerEvents="none" style={at(440, 275)}><Character kind="customer" width={215} height={270} /></View>
      {scene >= 11 && scene <= 23 && <View pointerEvents="none" style={at(430, 454)}><BasketArt count={count} width={130} height={94} /></View>}
      {scene < 3 && <Pressable accessibilityRole="button" accessibilityLabel="손님 주문 받기" onPress={advance} style={at(440, 275, 215, 270)} />}
      {(correction || success) && <View pointerEvents="none" style={at(260, -90)}><OrderFeedback count={count} target={target} /></View>}
      {scene >= 3 && scene < 24 && !correction && !success && <View style={[at(420, 133, 235, 110), panel, { flexDirection: 'row', gap: 18 }]}><Shell size={62} /><Text style={[label, { fontSize: 38 }]}>×{target}</Text></View>}
      <View style={[at(715, 180, 330, 335), panel, { gap: 18 }]}>
        {scene < 4 && <Text style={[label, { fontSize: 28 }]}>어서 오세요!</Text>}
        {scene === 4 && <><ShellPack count={target} width={280} height={130} separated /><Text style={label}>조개를 준비해 주세요</Text></>}
        {[5, 6].includes(scene) && <Text style={label}>조개를 골라 볼까요?</Text>}
        {[11, 12, 13].includes(scene) && <><ShellPack count={count} width={270} height={130} separated /><Text style={label}>손님에게 가져가요</Text></>}
        {(correction || success) && <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><ShellPack count={count} width={115} height={90} separated /><Text style={[label, { fontSize: 34 }]}>{correction ? '≠' : '='}</Text><ShellPack count={target} width={115} height={90} separated /></View>{scene === 23 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Coin size={44} /><Text style={label}>+3</Text></View>}</>}
      </View>
      {scene === 4 && <Button label={`조개 ${target}개 주문 확인`} text="확인 ✓" x={755} y={540} onPress={advance} />}
      {scene === 12 && <><Button label={`조개 ${count}개 건네주기`} text="건네주기 ❯" x={755} y={530} onPress={advance} /><Pressable accessibilityRole="button" accessibilityLabel="진열대로 돌아가 수량 바꾸기" onPress={() => dispatch({ type: 'shelf' })} style={at(410, 565, 280, 50)}><Text style={label}>‹ 진열대로 돌아가기</Text></Pressable></>}
      {correction && <Button label={count > target ? '조개가 많아요. 진열대에서 되돌리기' : '조개가 모자라요. 진열대에서 더 담기'} text="⟳" x={755} y={540} onPress={() => dispatch({ type: 'shelf' })} />}
      {scene === 23 && <Button label={state.completed === CUSTOMER_COUNT ? '오늘 장사 마치기' : '다음 손님 맞이하기'} text={state.completed === CUSTOMER_COUNT ? '오늘 장사 끝 ✓' : '다음 손님 ❯'} x={755} y={540} onPress={advance} />}
      {scene >= 24 && <View style={[at(290, 125, 520, 470), panel, { gap: 20 }]}><Text style={[label, { fontSize: 34 }]}>오늘 장사 끝!</Text><Character kind="cashier" width={150} height={150} /><Text style={label}>친구 {state.completed}명의 주문을 완성했어요</Text><View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}><Coin size={48} /><Text testID="shellstore-total" style={[label, { fontSize: 40 }]}>{state.coins}</Text></View><Button label={scene === 24 ? '오늘 장사 결과 보기' : '가게로 돌아가 새로 시작'} text={scene === 24 ? '결과 보기 ❯' : '다시 놀기 ⟳'} x={130} y={365} yellow onPress={scene === 24 ? advance : () => dispatch({ type: 'restart' })} /></View>}
    </>}
  </View>;
}
