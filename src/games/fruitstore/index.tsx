import { useLearningStore, logLearningAction } from '@/store/useLearningStore';
import { balance } from '@/learning/model';
import { trackAquarium } from '@/learning/aquarium';
import { trackAquariumPlay, type AquariumPlay } from './trackPlay';
import { GameText as Text } from '@/components/GameText';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AccessibilityInfo, AppState, BackHandler, Image, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStageRouter } from '@/hooks/useStageRouter';
import { useAquariumStore, type AquariumRun } from '@/store/useAquariumStore';
import type { GameSceneProps } from '../types';
import { aquariumStages, AQUARIUM_CUSTOMER_GOAL, gameReducer, createInitialState, completedOrdersFor, CUSTOMER_COUNT, REWARD, DEFAULT_KINDS, isShelf, orderFor, orderReviewState, orderItems, describeCounts, describeItems, transitionDelay } from './game';
import { COLORS, FruitStoreBoard, SCREENS } from './Scene';
import { WebFruitStoreBoard } from './WebBoard';
import { WEB_STAGE, isWideShellLayout } from './webLayout';
import { PORTRAIT } from './portraitLayout';
import type { Action } from './game';
import { scheduleSceneTransition } from './sceneTransition';
import { ENDING_SCREEN } from './game';
import { AquariumEnding } from './AquariumEnding';
import { AquariumHome } from './AquariumHome';

const transitionActivity = {
  isActive: () => AppState.currentState === 'active',
  subscribe: (changed: () => void) => {
    const listener = AppState.addEventListener('change', changed);
    return () => listener.remove();
  },
};

export function FruitStoreScene(_props: GameSceneProps) {
  const { back, go } = useStageRouter();
  const params = useLocalSearchParams<{ screen?: string; ending?: string }>();
  const preview = (__DEV__ && params.ending === '1') || (params.screen !== undefined && Number.isInteger(Number(params.screen)) && Number(params.screen) >= 1 && Number(params.screen) <= SCREENS.length);
  const [active, setActive] = useState<{ stage: number; run: AquariumRun; key: number } | null>(null);
  const sequence = useRef(0);
  const start = (stage: number, replay = false) => {
    const saved = useAquariumStore.getState();
    const entry = aquariumStages(saved.totalServed).find(item => item.stage === stage);
    if (!entry?.unlocked) return;
    const run = !replay && saved.runs[stage] || { state: createInitialState(entry.startAt, saved.previousOrders), taskId: null };
    saved.saveRun(stage, run);
    setActive({ stage, run, key: ++sequence.current });
  };
  if (preview) return <AquariumPlay initialRun={{ state: createInitialState(), taskId: null }} stage={1} onHome={() => go('/games/fruitstore')} onReplay={() => go('/games/fruitstore')} />;
  if (active) return <AquariumPlay key={active.key} initialRun={active.run} stage={active.stage} onHome={() => setActive(null)} onReplay={() => { useAquariumStore.getState().clearRun(active.stage); start(1, true); }} />;
  // A separate credits visit must not replace a paused replay of stage five.
  return <AquariumHome onStart={start} onExit={back} onEnding={() => setActive({ stage: 0, run: { state: createInitialState(AQUARIUM_CUSTOMER_GOAL), taskId: null }, key: ++sequence.current })} />;
}

function AquariumPlay({ initialRun, stage, onHome, onReplay }: { initialRun: AquariumRun; stage: number; onHome: () => void; onReplay: () => void }) {
  const params = useLocalSearchParams<{ screen?: string; ending?: string }>();
  const requested = Number(params.screen);
  const endingPreview = __DEV__ && params.ending === '1';
  const preview = endingPreview || Number.isInteger(requested) && requested >= 1 && requested <= SCREENS.length;
  const [previewIndex, setPreviewIndex] = useState(preview ? requested - 1 : 0);
  const [state, rawDispatch] = useReducer(gameReducer, initialRun.state);
  const stateRef = useRef(state);
  const taskRef = useRef<string | null>(initialRun.taskId);
  const playRef = useRef<AquariumPlay>(null);
  const wallet = useLearningStore(saved => balance(saved.data, 'fruitstore'));
  const dispatch = useCallback((action: Action) => {
    if (preview) return;
    const previous = stateRef.current;
    const next = gameReducer(previous, action);
    if (next === previous) return;
    taskRef.current = trackAquarium(previous, next, action, taskRef.current);
    playRef.current = trackAquariumPlay(previous, next, action, playRef.current, stage);
    const progress = useAquariumStore.getState();
    progress.remember(next.totalServed, completedOrdersFor(next));
    if (previous.screen === 24 && next.screen === 0) {
      progress.clearRun(stage);
      onHome();
      return;
    }
    progress.saveRun(stage, { state: next, taskId: taskRef.current });
    stateRef.current = next;
    rawDispatch(action);
  }, [preview, stage, onHome]);
  const [orderOpen, setOrderOpen] = useState(false);
  useEffect(() => () => playRef.current?.finish(false), []);
  const returnHome = useCallback(() => {
    if (!preview && [24, ENDING_SCREEN].includes(stateRef.current.screen)) useAquariumStore.getState().clearRun(stage);
    onHome();
  }, [preview, stage, onHome]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { if (orderOpen) setOrderOpen(false); else returnHome(); return true; });
    return () => subscription.remove();
  }, [orderOpen, returnHome]);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableWidth = width - insets.left - insets.right;
  const availableHeight = height - insets.top - insets.bottom;
  const touchPhone = Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches && Math.min(width, height) < 600;
  const wide = isWideShellLayout(Platform.OS, availableWidth, availableHeight, touchPhone);
  const design = wide ? WEB_STAGE : PORTRAIT;
  const fit = Math.max(0, Math.min(availableWidth / design.width, availableHeight / design.height));
  const geometry = { scale: fit, width: design.width * fit, height: design.height * fit };
  const Board = wide ? WebFruitStoreBoard : FruitStoreBoard;
  const { scale } = geometry;
  useEffect(() => { if (preview) setPreviewIndex(requested - 1); }, [requested, preview]);
  useEffect(() => {
    if (preview || orderOpen) return;
    const delay = transitionDelay(state.screen);
    if (delay === null) return;
    return scheduleSceneTransition(delay, () => dispatch({ type: 'advance', fromScreen: state.screen }), undefined, transitionActivity);
  }, [state.screen, preview, orderOpen, dispatch]);
  useEffect(() => {
    if (!preview && isShelf(state.screen)) AccessibilityInfo.announceForAccessibility(`봉지: ${describeItems(state.selected)}. 주문: ${describeCounts(orderFor(state))}.`);
  }, [state.selected.length, state.screen, preview]);

  const previewOrder = orderFor({ ...state, kinds: [...DEFAULT_KINDS], screen: previewIndex });
  const previewItems = previewIndex < 8 ? [] : orderItems({ ...previewOrder, shell: previewOrder.shell + ([10, 15, 16].includes(previewIndex) ? 1 : [8, 19, 20].includes(previewIndex) ? -1 : 0) });
  const shown = preview ? { ...state, kinds: [...DEFAULT_KINDS], screen: previewIndex, selected: previewItems, completed: previewIndex >= 24 ? CUSTOMER_COUNT : 0, coins: previewIndex >= 24 ? CUSTOMER_COUNT * REWARD : 0 } : { ...state, coins: wallet };
  const send = (action: Action) => {
    if (preview) return;
    dispatch(action);
  };
  const safeArea = { paddingLeft: insets.left, paddingRight: insets.right, paddingTop: insets.top, paddingBottom: insets.bottom };
  if (endingPreview || state.screen === ENDING_SCREEN) return <View style={[styles.root, safeArea]}>
    <StatusBar hidden />
    <AquariumEnding onHome={returnHome} onReplay={onReplay} />
  </View>;
  const stageSize = wide ? { width: availableWidth, height: availableHeight } : { width: geometry.width, height: geometry.height };
  const stageTransform = { width: design.width, height: design.height, left: (stageSize.width - design.width) / 2, top: (stageSize.height - design.height) / 2, transform: [{ scale }] };
  return (
    <View style={[styles.root, safeArea]}>
      <StatusBar hidden />
      {wide && <Image testID="shellstore-web-background" source={require('../../assets/design/bg/ocean.png')} resizeMode="cover" style={[StyleSheet.absoluteFill, { width, height }]} />}
      <View testID={wide ? 'shellstore-wide' : 'shellstore-portrait'} style={stageSize} aria-hidden={orderOpen} accessibilityElementsHidden={orderOpen} importantForAccessibility={orderOpen ? 'no-hide-descendants' : 'auto'}>
        <View pointerEvents={preview ? 'none' : 'auto'} style={[styles.stage, stageTransform]}>
          <Board state={shown} scale={scale} preview={preview} dispatch={send} onExit={returnHome} onOrder={() => { if (!preview) { logLearningAction(taskRef.current, 'help'); setOrderOpen(true); } }} />
        </View>
      </View>
      <Modal visible={orderOpen && !preview} transparent animationType="none" supportedOrientations={['portrait', 'portrait-upside-down', 'landscape-left', 'landscape-right']} onRequestClose={() => setOrderOpen(false)}>
        <View style={[styles.root, safeArea]} accessibilityViewIsModal>
          {wide && <Image source={require('../../assets/design/bg/ocean.png')} resizeMode="cover" style={[StyleSheet.absoluteFill, { width, height }]} />}
          <View style={stageSize}>
            <View style={[styles.stage, stageTransform]}>
              <Board review state={orderReviewState({ ...state, coins: wallet })} scale={scale} preview={false} dispatch={() => setOrderOpen(false)} onExit={() => setOrderOpen(false)} onOrder={() => {}} />
            </View>
          </View>
        </View>
      </Modal>
      {preview && <View style={styles.previewBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="이전 디자인 화면" onPress={() => setPreviewIndex(i => (i + 25) % 26)} style={styles.previewButton}><Text>‹</Text></Pressable>
        <Text style={styles.previewLabel}>{previewIndex + 1}/26 · {SCREENS[previewIndex].name}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="다음 디자인 화면" onPress={() => setPreviewIndex(i => (i + 1) % 26)} style={styles.previewButton}><Text>›</Text></Pressable>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'absolute' },
  root: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  previewBar: { position: 'absolute', bottom: 0, backgroundColor: '#ffffffed', borderRadius: 20, flexDirection: 'row', alignItems: 'center' },
  previewLabel: { fontSize: 11, color: COLORS.ink },
  previewButton: { minWidth: 44, height: 32, alignItems: 'center', justifyContent: 'center' },
});
