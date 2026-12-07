import { ItemSelection } from './ItemSelection';
import { ORDER_INVITE, ORDER_RETURN, ITEM_SELECTION, SELECTION_CLOSE, ITEM_KINDS } from './game';
import { StockCompartments } from './StockCompartments';
import { UnlockReward } from './UnlockReward';
import { ShopDialogue } from './ShopDialogue';
import { OceanLife } from './OceanLife';
import { customerIndexFor, stockPacks, BASKET_MOVE_MS } from './game';
import { PictureHint } from './PictureHint';
import { GameText as Text } from '@/components/GameText';
import { useCheckoutMotion, useCustomerEntrance, MovingBasket, CustomerReaction } from './GameMotion';
import { OrderPresentation } from './OrderPresentation';
import { orderFor, describeItems, ITEM_NAMES, itemKind } from './game';
import { useState } from 'react';
import { Animated, Pressable, View, type ViewStyle } from 'react-native';
import { availablePack, CUSTOMER_COUNT, isShelf, isSuccess, type Action, type State } from './game';
import { Button, DraggablePack, Header } from './Scene';
import { BasketArt, Character, Coin, GroundShadow, CounterArt, Register, AquariumArt, ShellPack, ItemCounts } from './PortraitArt';
import { OrderFeedback } from './OrderFeedback';
import { containsPoint } from './interaction';
import { WEB_STAGE, WEB_COUNTER_TARGET, WEB_COUNTER_BASKET, WEB_CUSTOMER, WEB_BASKET, WEB_FLOOR, WEB_FLOOR_SLOTS, webPacks, WEB_SHELF, webFloorSlotAt } from './webLayout';

const at = (x: number, y: number, width?: number, height?: number): ViewStyle => ({ position: 'absolute', left: x, top: y, width, height });
const panel: ViewStyle = { backgroundColor: '#EEFCFFF0', borderWidth: 3, borderColor: 'white', borderRadius: 28, alignItems: 'center', justifyContent: 'center' };
const label = { color: '#154E91', fontSize: 22, fontWeight: '800' as const };

type Props = { state: State; scale: number; preview: boolean; dispatch: (action: Action) => void; onExit: () => void; onOrder: () => void; review?: boolean };

export function WebFruitStoreBoard({ state, scale, preview, dispatch, onExit, onOrder, review = false }: Props) {
  const [chosenSlot, setChosenSlot] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const chosen = chosenSlot !== null && state.floor[chosenSlot].length ? chosenSlot : null;
  const count = state.selected.length;
  const order = orderFor(state);
  const scene = state.screen;
  const correction = scene === 15 || scene === 19;
  const success = isSuccess(scene) || scene === 23;
  const advance = () => dispatch({ type: 'advance', fromScreen: scene });

  const checkout = useCheckoutMotion(scene, preview, WEB_STAGE.width - WEB_BASKET.x, dispatch);
  const entrance = useCustomerEntrance(scene, customerIndexFor(state), preview, WEB_STAGE.width - WEB_CUSTOMER.x);
  const drag = (quantity: number) => setDragging(quantity > 0);
  return <Animated.View pointerEvents={checkout.busy ? 'none' : 'auto'} testID={`fruitstore-screen-${scene + 1}`} style={[{ ...WEB_STAGE, overflow: 'hidden' }, checkout.sceneStyle]}>
    <OceanLife width={WEB_STAGE.width} height={WEB_STAGE.height} preview={preview} />
    <Header state={state} onExit={onExit} />
    {isShelf(scene) ? <>
      <Pressable accessibilityRole="button" accessibilityLabel="주문서 다시 보기" onPress={onOrder} style={[at(905, 85, 170, 65), panel, { flexDirection: 'row', gap: 12 }]}><ItemCounts counts={order} size={Object.values(order).filter(Boolean).length > 3 ? 25 : 30} /></Pressable>

      <View pointerEvents="none" style={[at(WEB_SHELF.x, WEB_SHELF.y, 360, 276), { transformOrigin: 'top left', transform: [{ scale: 1.45 }] }]}><AquariumArt /></View>
      <StockCompartments slots={webPacks(stockPacks(state))} />
      <View pointerEvents="none" testID="shell-web-floor" style={[at(WEB_FLOOR.x, WEB_FLOOR.y, WEB_FLOOR.w, WEB_FLOOR.h), { borderRadius: 30, backgroundColor: dragging ? '#FFF0C3' : '#FFE7AE', borderWidth: 3, borderStyle: 'dashed', borderColor: 'white' }]} />
      {WEB_FLOOR_SLOTS.map((slot, i) => <View testID={`shell-web-floor-${i}`} key={i} pointerEvents="none" style={[at(slot.x, slot.y, slot.w, slot.h), { borderRadius: 18, backgroundColor: '#FFF8D677' }]} />)}
      <View testID="shell-counter-target" pointerEvents="none" style={at(WEB_COUNTER_TARGET.x, WEB_COUNTER_TARGET.y, WEB_COUNTER_TARGET.w, WEB_COUNTER_TARGET.h)} /><View testID="shell-shelf-cashier" pointerEvents="none" style={at(910, 285, 170, 190)}><Character kind="cashier" width={170} height={190} /></View>
      <View pointerEvents="none" style={at(895, 430)}><CounterArt width={185} height={100} /></View>
      <View pointerEvents="none" style={at(900, 385)}><Register /></View>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', width: WEB_STAGE.width, height: WEB_STAGE.height, zIndex: 6 }, checkout.basketStyle]}>{count > 0 ? <DraggablePack rect={WEB_BASKET} label={`봉지 ${describeItems(state.selected)} 꺼내기`} count={count} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { if (containsPoint(WEB_COUNTER_TARGET, x, y)) { checkout.start(); return; } const slot = webFloorSlotAt(x, y); if (slot !== null) { dispatch({ type: 'unbasket', slot }); setChosenSlot(slot); } }}><BasketArt count={count} items={state.selected} width={160} height={116} /></DraggablePack> : <View testID="empty-shell-basket" style={at(WEB_BASKET.x, WEB_BASKET.y, WEB_BASKET.w, WEB_BASKET.h)}><BasketArt count={0} width={160} height={116} /></View>}</Animated.View>
      <Button label="봉지 담기 완료" text="✓" x={890} y={490} w={58} h={58} disabled={count === 0 || checkout.busy} onPress={checkout.start} />
      {state.floor.map((group, index) => group.length > 0 && <DraggablePack key={`floor-${index}`} rect={WEB_FLOOR_SLOTS[index]} items={group} separated onDropItem={(id, x, y) => {
        const to = containsPoint(WEB_BASKET, x, y) ? 'basket' : containsPoint(WEB_SHELF, x, y) ? 'shelf' : webFloorSlotAt(x, y);
        if (to !== null) dispatch({ type: 'move-item', from: index, id, to });
      }} count={group.length} label={`바닥 묶음 ${index + 1}, ${describeItems(group)} 선택`} scale={scale} selected={chosen === index} onDrag={drag} onTap={() => setChosenSlot(chosen === index ? null : index)} onDrop={(x, y) => {
        if (containsPoint(WEB_BASKET, x, y)) { dispatch({ type: 'basket-floor', slot: index }); setChosenSlot(null); }
        else if (containsPoint(WEB_SHELF, x, y)) { dispatch({ type: 'return-floor', slot: index }); setChosenSlot(null); }
        else { const slot = webFloorSlotAt(x, y); if (slot !== null && slot !== index) { dispatch({ type: 'move-floor', from: index, to: slot }); setChosenSlot(slot); } }
      }} />)}
      <PictureHint kinds={ITEM_KINDS.filter(kind => order[kind] > 0)} mode={count > 0 ? "checkout" : "combine"} style={at(555, 235, 315, 125)} />
      {webPacks(stockPacks(state)).map(slot => { const index = slot.index; const remaining = availablePack(state, index).length; return remaining > 0 && <DraggablePack key={`pack-${index}`} rect={slot} separated stock items={availablePack(state, index)} label={`${ITEM_NAMES[itemKind(availablePack(state, index)[0])]} 묶음 ${index + 1}, ${remaining}개 바닥에 놓기`} count={remaining} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { const floor = webFloorSlotAt(x, y); if (floor !== null) { dispatch({ type: 'stage-pack', pack: index, slot: floor }); setChosenSlot(floor); } }} />; })}
    </> : <>
      <View pointerEvents="none" testID="shell-counter-cashier" style={at(345, 255, 180, 210)}><Character kind="cashier" width={180} height={210} /></View>
      <View pointerEvents="none" style={at(290, 430)}><CounterArt width={350} height={130} /></View>
      <View pointerEvents="none" style={at(310, 380)}><Register /></View>
      {scene < 23 && <Animated.View testID="customer-entrance" pointerEvents="none" style={[{ position: 'absolute', ...WEB_STAGE }, entrance.actorStyle]}><View testID="shell-customer-shadow" pointerEvents="none" style={at(770, 546, 140, 18)}><GroundShadow width={140} height={18} /></View>
      <View testID="shell-delivery-target" pointerEvents="none" style={at(WEB_CUSTOMER.x, WEB_CUSTOMER.y, WEB_CUSTOMER.w, WEB_CUSTOMER.h)}><CustomerReaction customerIndex={customerIndexFor(state)} reaction={correction ? 'retry' : success ? 'correct' : 'idle'} preview={preview} width={WEB_CUSTOMER.w} height={WEB_CUSTOMER.h} /></View></Animated.View>}
      {scene >= 5 && scene < 24 && <Pressable accessibilityRole="button" accessibilityLabel="주문서 다시 보기" onPress={onOrder} style={[at(905, 85, 170, 65), panel]}><ItemCounts counts={order} size={Object.values(order).filter(Boolean).length > 3 ? 25 : 30} /></Pressable>}
      {scene === 6 && <View pointerEvents="none" style={at(460, 410)}><BasketArt count={0} width={145} height={105} /></View>}
      {scene === 12 ? <DraggablePack rect={WEB_COUNTER_BASKET} label="손님에게 건넬 봉지" count={count} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => {
        if (containsPoint(WEB_CUSTOMER, x, y)) dispatch({ type: 'deliver' });
        else if (x < 160) dispatch({ type: 'shelf' });
      }}><BasketArt count={count} items={state.selected} width={145} height={105} /></DraggablePack> : scene >= 11 && scene < 23 && <MovingBasket key={`basket-${scene}`} x={scene >= 13 ? 640 : 460} y={410} fromX={scene === 11 ? -145 : scene === 13 ? 460 : 640} preview={preview} duration={BASKET_MOVE_MS}><BasketArt count={count} items={state.selected} width={145} height={105} /></MovingBasket>}
      {scene === 12 && <PictureHint kinds={ITEM_KINDS.filter(kind => order[kind] > 0)} mode="deliver" compact style={at(460, 520, 250, 75)} />}
      {(correction || success) && scene < 23 && <View pointerEvents="none" style={at(500, -40)}><OrderFeedback key={`feedback-${scene}`} items={state.selected} order={order} preview={preview} /></View>}
      {scene === 23 && <View pointerEvents="none" style={[at(370, 385, 180, 55), { flexDirection: 'row', gap: 12 }]}>{[0, 1, 2].map(i => <Coin key={i} size={45} />)}</View>}
      {(scene === 3 || scene === 4 || scene >= 24) && <View pointerEvents="none" style={{ position: 'absolute', ...WEB_STAGE, backgroundColor: '#123D7755' }} />}
      <Animated.View testID="customer-greeting" pointerEvents="none" style={[{ position: 'absolute', ...WEB_STAGE }, entrance.greetingStyle]}><ShopDialogue scene={scene} wide={true} preview={preview} /></Animated.View>
      {(scene >= 2 && scene <= 4 || scene === ORDER_INVITE || scene === ORDER_RETURN) && <OrderPresentation scene={scene} wide order={order} preview={preview} review={review} onConfirm={advance} />}
      {scene >= 24 && <View style={[at(310, 155, 500, scene === 25 ? 380 : 330), panel, { gap: 12, paddingTop: 20, justifyContent: 'flex-start' }]}>
        <UnlockReward totalServed={state.totalServed} size={85} />
        <View style={{ flexDirection: 'row', gap: 25 }}>{Array.from({ length: CUSTOMER_COUNT }, (_, i) => <View key={i}><Character kind="customer" customerIndex={i} width={60} height={70} /><Text style={{ color: '#18B899', textAlign: 'center', fontSize: 24 }}>✓</Text></View>)}</View>
        <View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}><Coin size={40} /><Text testID="shellstore-total" style={[label, { fontSize: 32 }]}>{state.coins}</Text></View>
        {scene === 25 && <Button label="가게로 돌아가 새로 시작" text="⟳" x={130} y={290} w={240} h={65} yellow onPress={() => dispatch({ type: 'restart' })} />}
      </View>}
    </>}
    {(scene === ITEM_SELECTION || scene === SELECTION_CLOSE) && <ItemSelection state={state} wide dispatch={dispatch} />}
  </Animated.View>;
}
