import { ItemSelection } from './ItemSelection';
import { countablePack } from './packLayout';
import { ORDER_INVITE, ORDER_RETURN, ITEM_SELECTION, SELECTION_CLOSE, ITEM_KINDS } from './game';
import { StockCompartments } from './StockCompartments';
import { Button } from './Button';
import { UnlockReward } from './UnlockReward';
import { ShopDialogue } from './ShopDialogue';
import { OceanLife } from './OceanLife';
import { PictureHint } from './PictureHint';
import { GameText as Text } from '@/components/GameText';
import { useCheckoutMotion, useCustomerEntrance, MovingBasket, CustomerReaction } from './GameMotion';
import { OrderPresentation } from './OrderPresentation';
import { customerIndexFor, stockPacks, BASKET_MOVE_MS, orderFor, orderItems, describeCounts, describeItems, ITEM_NAMES, itemKind } from './game';
import { OrderFeedback } from './OrderFeedback';
import { useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';

import { CUSTOMER_COUNT, isShelf, isSuccess, orderSize, availablePack } from './game';
import type { Action, State } from './game';
import { ART, BasketArt, Character, Coin, GroundShadow, CounterArt, Register, AquariumArt, Shell, ShellPack, ItemCounts, SeaItem } from './PortraitArt';
import { PORTRAIT, PORTRAIT_BASKET, shelfSlots } from './portraitLayout';
import { BASKET, SHELF, FLOOR, FLOOR_SLOTS, containsPoint, floorSlotAt, TAP_DISTANCE } from './interaction';

export const COLORS = { background: '#02B6EF', ink: '#143A9F' };
export const SCREENS = ['손님 도착', '손님 맞이', '주문 받기', '주문서 열기', '주문 확인', '진열대로', '진열대 도착', '물건 고르기', '조개 담기', '주문 수량 완성', '많이 담았어요', '계산대로', '건네주기', '수량 확인', '주문 성공', '많아요', '조개 되돌리기', '수량 수정 완료', '주문 성공', '모자라요', '조개 더 담기', '수량 수정 완료', '주문 성공', '보상', '장사 완료', '오늘의 결과'].map(name => ({ name }));
const at = (left: number, top: number, width?: number, height?: number): ViewStyle => ({ position: 'absolute', left, top, width, height });

export { Button } from './Button';

export function Header({ state, onExit }: { state: State; onExit: () => void }) {
  return <>
    <Button label="수족관 홈으로 돌아가기" text="‹" x={10} y={28} w={54} h={54} onPress={onExit} />
    <View style={[at(69, 28, 309, 49), styles.header]}>
      {Array.from({ length: CUSTOMER_COUNT }, (_, i) => <View key={i} style={{ opacity: i <= state.completed ? 1 : .24 }}><Character kind="customer" customerIndex={i} width={35} height={39} />{i < state.completed && <Text style={styles.check}>✓</Text>}</View>)}
      <View style={styles.divider} /><Coin size={33} /><Text testID="shellstore-coins" style={styles.coinCount}>{state.coins}</Text>
    </View>
  </>;
}

function Order({ onPress, order }: { onPress: () => void; order: ReturnType<typeof orderFor> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="주문서 다시 보기" onPress={onPress} style={[at(247, 88, 128, 58), styles.ticket]}><ItemCounts counts={order} size={Object.values(order).filter(n => n > 0).length > 3 ? 21 : 28} /><Text style={styles.star}>★</Text></Pressable>;
}

export function DraggablePack({ rect, label, count, items, scale, onTap, onDrop, onDrag, selected = false, separated = false, stock = false, children, onDropItem }: {
  rect: { x: number; y: number; w: number; h: number }; label: string; count: number; items?: readonly number[]; scale: number;
  onTap: () => void; onDrop: (x: number, y: number) => void; onDrag: (quantity: number) => void; selected?: boolean; separated?: boolean; stock?: boolean; children?: ReactNode; onDropItem?: (id: number, x: number, y: number) => void;
}) {
  const offset = useRef(new Animated.ValueXY()).current;
  const travel = useRef(0);
  const grab = useRef({ x: rect.w / 2, y: rect.h / 2 });
  const [dragging, setDragging] = useState(false);
  const current = useRef({ scale, onTap, onDrop, onDrag, count, rect });
  current.current = { scale, onTap, onDrop, onDrag, count, rect };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      // The group surface fills the card, so drops follow the actual finger position.
      if (onDropItem) {
        const unit = Platform.OS === 'web' ? current.current.scale : 1;
        grab.current = { x: event.nativeEvent.locationX / unit, y: event.nativeEvent.locationY / unit };
      }
      offset.stopAnimation(); offset.setValue({ x: 0, y: 0 }); travel.current = 0; },
    onPanResponderMove: (_, g) => {
      travel.current = Math.max(travel.current, Math.abs(g.dx) + Math.abs(g.dy));
      if (travel.current > TAP_DISTANCE) { setDragging(true); current.current.onDrag(current.current.count); }
      offset.setValue({ x: g.dx / current.current.scale, y: g.dy / current.current.scale });
    },
    onPanResponderRelease: (_, g) => {
      const now = current.current;
      const x = now.rect.x + (onDropItem ? grab.current.x : now.rect.w / 2) + g.dx / now.scale;
      const y = now.rect.y + (onDropItem ? grab.current.y : now.rect.h / 2) + g.dy / now.scale;
      const distance = Math.max(travel.current, Math.abs(g.dx) + Math.abs(g.dy));
      setDragging(false); now.onDrag(0);
      // A drag returning to its origin is a cancellation, never an activation.
      if (distance <= TAP_DISTANCE) now.onTap();
      else if (Math.abs(g.dx) + Math.abs(g.dy) > TAP_DISTANCE) now.onDrop(x, y);
      Animated.spring(offset, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
    },
    onPanResponderTerminate: () => { setDragging(false); current.current.onDrag(0); offset.setValue({ x: 0, y: 0 }); },
  }), [offset]);
  const keyboard = Platform.OS === 'web' ? { tabIndex: 0 as const, onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } } } : {};
  return <Animated.View {...(onDropItem ? {} : responder.panHandlers)} {...keyboard} accessible={!onDropItem} role={onDropItem ? 'group' : 'button'} accessibilityLabel={label} accessibilityState={{ selected }} accessibilityHint="원하는 자리로 끌어서 놓아 주세요" accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={onTap} onAccessibilityTap={onTap} style={[at(rect.x, rect.y, rect.w, rect.h), selected && styles.selectedPack, { zIndex: dragging ? 50 : 5, transform: offset.getTranslateTransform() }]}>{children ?? (items && onDropItem ? <View pointerEvents="box-none" style={{ width: rect.w, height: rect.h }}><View {...responder.panHandlers} {...keyboard} testID={stock ? 'stock-group-handle' : 'floor-group-handle'} accessible accessibilityRole="button" accessibilityLabel="묶음 전체 끌기" style={{ position: 'absolute', left: 0, top: 0, width: rect.w, height: rect.h, borderRadius: 18, borderWidth: stock ? 0 : 2, borderColor: selected || dragging ? '#00B5DB' : '#DCC58C', backgroundColor: stock ? 'transparent' : '#FFF8DB' }} />{items.map((id, i) => {
    const columns = Math.min(items.length, 3);
    const position = stock ? countablePack(items.length, rect.w, rect.h)[i] : null;
    const size = position?.size ?? Math.min(38, rect.w / columns, (rect.h - 15) / Math.ceil(items.length / columns));
    const row = Math.floor(i / columns);
    const cells = Math.min(columns, items.length - row * columns);
    return <DraggablePack key={id} rect={{ x: position?.x ?? (rect.w - cells * size) / 2 + i % columns * size, y: position?.y ?? row * size, w: size, h: size }} label={`${ITEM_NAMES[itemKind(id)]} 한 개 꺼내기 ${id}`} count={1} scale={scale} onTap={() => {}} onDrag={n => { setDragging(n > 0); onDrag(n); }} onDrop={(x, y) => onDropItem(id, rect.x + x, rect.y + y)}><SeaItem kind={itemKind(id)} size={size} /></DraggablePack>;
  })}</View> : <ShellPack count={count} items={items} width={rect.w} height={rect.h} separated={separated} stock={stock} />)}</Animated.View>;
}

export function StockPack({ state, slot, scale, dispatch, basket, floorAt, onChoose, onDrag }: {
  state: State; slot: { index: number; x: number; y: number; w: number; h: number }; scale: number;
  dispatch: (action: Action) => void; basket: { x: number; y: number; w: number; h: number };
  floorAt: (x: number, y: number) => number | null; onChoose: (slot: number) => void; onDrag: (count: number) => void;
}) {
  const items = availablePack(state, slot.index);
  if (!items.length) return null;
  return <DraggablePack rect={slot} separated stock items={items} count={items.length} scale={scale}
    label={`${ITEM_NAMES[itemKind(items[0])]} 묶음 ${slot.index + 1}, ${items.length}개 옮기기`} onTap={() => {}} onDrag={onDrag}
    onDropItem={(id, x, y) => {
      const to = containsPoint(basket, x, y) ? 'basket' : floorAt(x, y);
      if (to !== null) { dispatch({ type: 'stock-item', pack: slot.index, id, to }); if (typeof to === 'number') onChoose(to); }
    }}
    onDrop={(x, y) => {
      if (containsPoint(basket, x, y)) { dispatch({ type: 'basket-pack', pack: slot.index }); return; }
      const target = floorAt(x, y);
      if (target !== null) { dispatch({ type: 'stage-pack', pack: slot.index, slot: target }); onChoose(target); }
    }} />;
}

export function FruitStoreBoard({ state, scale, preview, dispatch, onExit, onOrder, review = false }: {
  state: State; scale: number; preview: boolean; dispatch: (action: Action) => void; onExit: () => void; onOrder: () => void; review?: boolean;
}) {
  const [dragSource, setDragSource] = useState<'shelf' | 'floor' | 'basket' | null>(null);
  const [chosenSlot, setChosenSlot] = useState<number | null>(null);
  const chosen = chosenSlot !== null && state.floor[chosenSlot].length > 0 ? chosenSlot : null;
  const shelf = isShelf(state.screen);
  const count = state.selected.length;
  const target = orderSize(state);
  const order = orderFor(state);
  const requestedItems = orderItems(order);
  const correction = [15, 19].includes(state.screen);
  const success = isSuccess(state.screen) || state.screen === 23;
  const advance = () => dispatch({ type: 'advance', fromScreen: state.screen });
  const scene = state.screen;
  const { x, y, w, h } = PORTRAIT_BASKET;
  const counterTarget = { x: 225, y: 558, w: 145, h: 121 };
  const customer = { x: 215, y: 375, w: 175, h: 100 };
  const counterBasket = { x: 145, y: 520, w: 120, h: 87 };
  const checkout = useCheckoutMotion(scene, preview, PORTRAIT.width - BASKET.x, dispatch);
  const entrance = useCustomerEntrance(scene, customerIndexFor(state), preview, PORTRAIT.width - customer.x + 30);
  return <Animated.View pointerEvents={checkout.busy ? 'none' : 'auto'} testID={`fruitstore-screen-${scene + 1}`} style={[styles.board, checkout.sceneStyle]}>
    <Image source={ART.ocean} resizeMode="cover" style={styles.background} accessible={false} />
    <OceanLife width={PORTRAIT.width} height={PORTRAIT.height} preview={preview} />
    <>
      <Header state={state} onExit={onExit} />
      {shelf ? <>
        <Order onPress={onOrder} order={order} />
        <View pointerEvents="none" style={at(15, 147)}><AquariumArt /></View>
        <StockCompartments slots={shelfSlots(stockPacks(state))} />
        <View testID="shell-counter-target" pointerEvents="none" style={at(225, 570, 145, 121)}><Character kind="cashier" width={145} height={121} /></View>
        <View pointerEvents="none" style={at(70, 663)}><CounterArt width={310} height={116} /></View>
        <View pointerEvents="none" style={at(303, 616)}><Register /></View>
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', width: PORTRAIT.width, height: PORTRAIT.height, zIndex: 6 }, checkout.basketStyle]}>{count > 0 ? <DraggablePack rect={BASKET} label={`봉지 ${describeItems(state.selected)} 꺼내기`} count={count} scale={scale} onTap={() => {}} onDrag={n => setDragSource(n ? 'basket' : null)} onDrop={(dropX, dropY) => { if (containsPoint(counterTarget, dropX, dropY)) { checkout.start(); return; } const target = floorSlotAt(dropX, dropY); if (target !== null) { dispatch({ type: 'unbasket', slot: target }); setChosenSlot(target); } }}><BasketArt count={count} items={state.selected} /></DraggablePack> : <View testID="empty-shell-basket" style={at(x, y, w, h)}><BasketArt count={0} /></View>}</Animated.View>
        <Button label="봉지 담기 완료" text="✓" x={203} y={677} w={54} h={54} disabled={count === 0 || checkout.busy} onPress={checkout.start} />
        {(dragSource === 'floor' || dragSource === 'shelf') && <View pointerEvents="none" style={[at(x, y, w, h), styles.dropTarget]} />}

        <View pointerEvents="none" style={[at(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h), styles.floorArea, (dragSource === 'shelf' || dragSource === 'basket') && styles.floorActive]} />
        {FLOOR_SLOTS.map((slot, index) => <View testID={`shell-floor-${index}`} key={`spot-${index}`} pointerEvents="none" style={[at(slot.x, slot.y, slot.w, slot.h), styles.floorSpot]} />)}
        {state.floor.map((group, index) => group.length > 0 && <DraggablePack key={`floor-${index}`} rect={FLOOR_SLOTS[index]} items={group} separated onDropItem={(id, x, y) => {
          const to = containsPoint(BASKET, x, y) ? 'basket' : containsPoint(SHELF, x, y) ? 'shelf' : floorSlotAt(x, y);
          if (to !== null) dispatch({ type: 'move-item', from: index, id, to });
        }} label={`바닥 묶음 ${index + 1}, ${describeItems(group)} 선택`} count={group.length} scale={scale} selected={chosen === index} onDrag={n => setDragSource(n ? 'floor' : null)} onTap={() => {
          setChosenSlot(chosen === index ? null : index);
        }} onDrop={(dropX, dropY) => {
          if (containsPoint(BASKET, dropX, dropY)) { dispatch({ type: 'basket-floor', slot: index }); setChosenSlot(null); return; }
          if (containsPoint(SHELF, dropX, dropY)) { dispatch({ type: 'return-floor', slot: index }); setChosenSlot(null); return; }
          const target = floorSlotAt(dropX, dropY);
          if (target !== null && target !== index) { dispatch({ type: 'move-floor', from: index, to: target }); setChosenSlot(target); }
        }} />)}
        <PictureHint kinds={ITEM_KINDS.filter(kind => order[kind] > 0)} compact mode={count > 0 ? "checkout" : "combine"} style={at(15, 565, 205, 55)} />
        {shelfSlots(stockPacks(state)).map(slot => <StockPack key={slot.index} state={state} slot={slot} scale={scale} dispatch={dispatch} basket={BASKET} floorAt={floorSlotAt} onChoose={setChosenSlot} onDrag={n => setDragSource(n ? 'shelf' : null)} />)}

      </> : <>
        <View pointerEvents="none" style={at(-18, 220, 130, 15)}><View style={styles.sideShelf} /></View>
        <View pointerEvents="none" style={at(22, 169)}><Shell size={66} /></View>
        <View pointerEvents="none" style={at(-18, 311, 130, 15)}><View style={styles.sideShelf} /></View>
        <View pointerEvents="none" style={at(22, 260)}><Shell size={66} /></View>
        <View pointerEvents="none" testID="shell-counter-cashier" style={at(41, 319, 210, 172)}><Character kind="cashier" width={210} height={172} /></View>
        <View pointerEvents="none" style={at(16, 476)}><CounterArt width={222} height={83} /></View>
        <View pointerEvents="none" style={at(29, 425)}><Register /></View>
        <Animated.View testID="customer-entrance" pointerEvents="none" style={[StyleSheet.absoluteFill, entrance.actorStyle]}><View testID="shell-customer-shadow" pointerEvents="none" style={at(227, 563, 115, 15)}><GroundShadow width={115} height={15} /></View>
        <View testID="shell-delivery-target" pointerEvents="none" style={at(customer.x, customer.y, customer.w, customer.h)}><View style={at(-30, -20)}><CustomerReaction customerIndex={customerIndexFor(state)} reaction={correction ? 'retry' : success ? 'correct' : 'idle'} preview={preview} width={205} height={240} /></View></View></Animated.View>
        {scene >= 5 && scene < 24 && !correction && !success && <View style={[at(177, 231, 185, 100), styles.thought]}><ItemCounts counts={order} size={Object.values(order).filter(Boolean).length > 3 ? 30 : 42} /><View style={styles.thoughtDot} /></View>}
        {(correction || success) && <OrderFeedback key={`feedback-${scene}`} items={state.selected} order={order} preview={preview} />}
        {scene === 6 && <View pointerEvents="none" style={at(145, 520)}><BasketArt count={0} width={120} height={87} /></View>}
        {(scene === 3 || scene === 4) && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#123D7755' }]} />}
        <Animated.View testID="customer-greeting" pointerEvents="none" style={[StyleSheet.absoluteFill, entrance.greetingStyle]}><ShopDialogue scene={scene} wide={false} preview={preview} /></Animated.View>
        {(scene >= 2 && scene <= 4 || scene === ORDER_INVITE || scene === ORDER_RETURN) && <OrderPresentation scene={scene} wide={false} order={order} preview={preview} review={review} onConfirm={advance} />}
        {scene === 12 ? <DraggablePack rect={counterBasket} label="손님에게 건넬 봉지" count={count} scale={scale} onTap={() => {}} onDrag={() => {}} onDrop={(x, y) => {
          if (containsPoint(customer, x, y)) dispatch({ type: 'deliver' });
          else if (x < 100 && y < 360) dispatch({ type: 'shelf' });
        }}><BasketArt count={count} items={state.selected} width={120} height={87} /></DraggablePack> : scene >= 11 && scene <= 23 && <MovingBasket key={`basket-${scene}`} x={scene >= 13 ? 230 : 145} y={scene >= 13 ? 459 : 520} fromX={scene === 11 ? -120 : scene === 13 ? 145 : 230} fromY={scene === 11 || scene === 13 ? 520 : 459} preview={preview} duration={BASKET_MOVE_MS}><BasketArt count={count} items={state.selected} width={120} height={87} /></MovingBasket>}
        {scene === 12 && <PictureHint kinds={ITEM_KINDS.filter(kind => order[kind] > 0)} mode="deliver" compact style={at(85, 650, 215, 78)} />}
        {(correction || success) && <>
          <View style={[at(54, 571, 282, 76), styles.comparison]}><View><ShellPack count={count} items={state.selected} width={73} height={56} /></View><Text style={[styles.equal, { color: correction ? '#FF3157' : '#25B87C' }]}>{correction ? '≠' : '='}</Text><ShellPack count={target} items={requestedItems} width={95} height={56} separated /></View>

        </>}
        {scene === 23 && <><View style={[at(139, 657, 112, 48), styles.reward]}><Coin size={37} /><Text style={styles.orderNumber}>+3</Text></View></>}
        {scene === 2 && <Pressable accessibilityRole="button" accessibilityLabel="손님 주문 받기" onPress={advance} style={at(185, 355, 205, 240)} />}
        {scene >= 24 && <View style={[at(34, 188, 322, 526), styles.summary]}><Text style={styles.summaryTitle}>✓</Text><UnlockReward totalServed={state.totalServed} size={100} /><View style={{ flexDirection: 'row' }}>{Array.from({ length: state.completed }, (_, i) => <Character key={i} kind="customer" customerIndex={i} width={40} height={45} />)}</View><View style={styles.reward}><Coin size={48} /><Text testID="shellstore-total" style={styles.total}>{state.coins}</Text></View><Button label={scene === 24 ? '다음 손님 맞이하기' : '가게로 돌아가 새로 시작'} text={scene === 24 ? '❯' : '⟳'} x={30} y={420} w={260} yellow onPress={scene === 24 ? advance : () => dispatch({ type: 'restart' })} /></View>}
      </>}
    </>
    {(scene === ITEM_SELECTION || scene === SELECTION_CLOSE) && <ItemSelection state={state} wide={false} dispatch={dispatch} />}
    {preview && <View pointerEvents="none" style={StyleSheet.absoluteFill} />}
  </Animated.View>;
}

const styles = StyleSheet.create({
  board: { width: PORTRAIT.width, height: PORTRAIT.height, overflow: 'hidden', backgroundColor: COLORS.background },
  background: { position: 'absolute', width: '100%', height: '100%' },
  header: { borderWidth: 3, borderColor: 'white', borderRadius: 24, backgroundColor: '#E8FBFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', boxShadow: '0 4px 0 #298FE4' },
  check: { position: 'absolute', right: 0, bottom: 0, color: '#04AC8C', fontWeight: '900', fontSize: 17 },
  divider: { width: 3, height: 29, backgroundColor: '#51D9FA', marginHorizontal: 5, borderRadius: 3 },
  coinCount: { color: '#142D87', fontWeight: '900', fontSize: 26, minWidth: 30 },
  ticket: { backgroundColor: '#FFF4DD', borderWidth: 3, borderColor: 'white', borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #75A4F2' },
  star: { position: 'absolute', left: -13, top: -21, color: '#FF87CC', fontSize: 38, textShadowColor: 'white', textShadowRadius: 2, textShadowOffset: { width: 0, height: 0 } },
  orderNumber: { color: '#123D9D', fontSize: 31, fontWeight: '900' },
  floorInstruction: { textAlign: 'center', color: '#805329', fontWeight: '700', fontSize: 12, lineHeight: 18 },
  floorArea: { borderWidth: 2, borderColor: '#FFF8DB', borderStyle: 'dashed', borderRadius: 25, backgroundColor: '#FFE5A0' },
  floorActive: { borderWidth: 3, borderColor: 'white', backgroundColor: '#FFF0B9' },
  floorSpot: { borderRadius: 22, backgroundColor: '#FFDF8222' },
  selectedPack: { borderWidth: 2, borderColor: '#00AEEB', borderRadius: 20, backgroundColor: '#FFFCE8AA' },
  floorTools: { flexDirection: 'row', gap: 7, zIndex: 10 },
  floorTool: { width: 65, height: 46, borderRadius: 17, backgroundColor: '#ECFEFF', borderWidth: 2, borderColor: 'white', alignItems: 'center', justifyContent: 'center' },
  toolIcon: { color: '#1274BE', fontSize: 22, fontWeight: '900', lineHeight: 24 },
  toolLabel: { color: '#16449C', fontSize: 10, fontWeight: '700', lineHeight: 13 },
  dropTarget: { borderRadius: 19, outlineWidth: 3, outlineColor: 'white', outlineStyle: 'dashed', backgroundColor: '#FFFF9955' },
  sideShelf: { flex: 1, borderRadius: 20, backgroundColor: '#91E63D', borderWidth: 3, borderColor: '#DDFF9F', boxShadow: '0 8px 0 #26BA72' },
  thought: { borderRadius: 47, borderWidth: 3, borderColor: 'white', backgroundColor: '#F5F0FF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #9198F0' },
  thoughtDot: { position: 'absolute', width: 13, height: 13, borderRadius: 10, backgroundColor: 'white', bottom: -23, left: 79 },
  comparison: { borderRadius: 35, backgroundColor: '#FFFEF1', borderWidth: 3, borderColor: 'white', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4, boxShadow: '0 4px 0 #F4B976' },
  equal: { fontSize: 43, fontWeight: '900', marginHorizontal: 2 },
  feedback: { textAlign: 'center', color: '#733F1A', fontSize: 19, fontWeight: '800', marginTop: 35 },
  return: { alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: '#FFF8DA', borderWidth: 2, borderColor: 'white' },
  returnText: { color: '#123D9D', fontWeight: '800', fontSize: 15 },
  reward: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  summary: { backgroundColor: '#F0FCFF', borderRadius: 35, borderWidth: 4, borderColor: 'white', alignItems: 'center', paddingTop: 22, gap: 15, boxShadow: '0 8px 0 #257BD955' },
  summaryTitle: { fontSize: 32, fontWeight: '900', color: COLORS.ink },
  summaryCopy: { color: COLORS.ink, fontSize: 16, fontWeight: '700' },
  total: { color: COLORS.ink, fontSize: 46, fontWeight: '900' },
});
