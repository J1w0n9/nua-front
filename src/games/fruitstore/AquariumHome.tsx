import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { StageBackdrop } from '@/components/StageBackdrop';
import { GameText as Text } from '@/components/GameText';
import { WalletBadge } from '@/components/WalletBadge';
import { useAquariumStore } from '@/store/useAquariumStore';
import { ART, SeaItem } from './PortraitArt';
import { OceanActionButton } from './OceanActionButton';
import { aquariumStages, CUSTOMER_COUNT, ITEM_NAMES } from './game';

function Lock() {
  return <Svg width={38} height={44} viewBox="0 0 38 44"><Path d="M10 20V12a9 9 0 0118 0v8" fill="none" stroke="#477A9A" strokeWidth={5} /><Rect x={3} y={17} width={32} height={24} rx={8} fill="#F5E2A2" stroke="white" strokeWidth={3} /><Path d="M19 26v7" stroke="#AC8748" strokeWidth={4} strokeLinecap="round" /></Svg>;
}

export function AquariumHome({ onStart, onExit, onEnding }: { onStart: (stage: number) => void; onExit: () => void; onEnding: () => void }) {
  const totalServed = useAquariumStore(s => s.totalServed);
  const runs = useAquariumStore(s => s.runs);
  const stages = aquariumStages(totalServed);
  const { width } = useWindowDimensions();
  const compact = width < 650;
  const narrow = width < 360;
  const cardWidth = compact ? Math.min(174, (width - 56) / 2) : Math.min(192, (width - 112) / 5);
  return <View testID="aquarium-home" style={styles.root}>
    <StageBackdrop />
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="게임 선택으로 돌아가기" onPress={onExit} style={{ width: 56, height: 56 }}><OceanActionButton icon="back" width={56} height={56} disabled={false} /></Pressable>
        <Text accessibilityRole="header" style={[styles.title, { fontSize: compact ? 23 : 32 }]}>꼬마 수족관</Text>
        <WalletBadge game="fruitstore" size={compact ? 20 : 24} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.welcome}>
          <Image source={ART.cashier} resizeMode="contain" style={{ width: narrow ? 76 : compact ? 100 : 140, height: compact ? 130 : 180 }} />
          <View accessibilityLabel="한 단계에서 손님 세 명을 만나면 다음 어항이 열려요" style={[styles.bubble, narrow && { padding: 10, gap: 6 }]}>
            <View style={{ flexDirection: 'row' }}>{Array.from({ length: CUSTOMER_COUNT }, (_, i) => <Image key={i} source={ART.customer} resizeMode="contain" style={{ width: narrow ? 28 : compact ? 32 : 44, height: compact ? 44 : 58 }} />)}</View>
            <Text style={{ fontSize: 28, color: '#208CAD' }}>→</Text>
            <SeaItem kind={stages.find(s => s.completed < CUSTOMER_COUNT)?.kind ?? 'seaweed'} size={compact ? 44 : 64} />
          </View>
        </View>
        <View style={[styles.cards, { maxWidth: 1120 }]}>
          {stages.map(({ stage, kind, completed, unlocked }) => {
            const resume = !!runs[stage];
            const done = completed === CUSTOMER_COUNT;
            const current = unlocked && !done;
            return <Pressable key={stage} testID={`aquarium-stage-${stage}`} accessibilityRole="button" disabled={!unlocked} accessibilityState={{ disabled: !unlocked }}
              accessibilityLabel={`${stage}단계 ${ITEM_NAMES[kind]}, ${!unlocked ? '잠김' : resume ? '이어하기' : done ? '다시 하기' : '시작'}, 손님 ${completed}/${CUSTOMER_COUNT}`}
              onPress={() => onStart(stage)} style={({ pressed }) => [styles.card, { width: cardWidth, marginTop: !compact && stage % 2 === 0 ? 32 : 0, transform: [{ scale: pressed ? .96 : 1 }] }, current && styles.current, !unlocked && styles.locked]}>
              <View style={[styles.number, done && { backgroundColor: '#FCE58B' }]}><Text style={styles.numberText}>{stage}</Text></View>
              <View pointerEvents="none" style={[styles.tank, { height: cardWidth * .8 }]}>
                <View style={styles.waterline} /><View style={styles.shine} /><View style={styles.sand} />
                <View style={{ opacity: unlocked ? 1 : .28 }}><SeaItem kind={kind} size={cardWidth * .59} /></View>
                {!unlocked && <View style={styles.lock}><Lock /></View>}
              </View>
              <View pointerEvents="none" style={styles.guests}>{Array.from({ length: CUSTOMER_COUNT }, (_, i) => <Image key={i} source={ART.customer} resizeMode="contain" style={{ width: cardWidth * .19, height: cardWidth * .25, opacity: i < completed ? 1 : .23 }} />)}</View>
              {unlocked && <View pointerEvents="none" style={[styles.play, done && !resume && { backgroundColor: '#DBF5F5' }]}>
                <Svg width={28} height={28} viewBox="0 0 28 28">{done && !resume ? <Path d="M22 12a9 9 0 10-1 9M22 4v8h-8" fill="none" stroke="#147BA6" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : <Path d="M9 4L24 14L9 24Z" fill="white" stroke="#1677A6" strokeWidth={2} strokeLinejoin="round" />}</Svg>
              </View>}
            </Pressable>;
          })}
        </View>
        {stages.every(s => s.completed === CUSTOMER_COUNT) && <Pressable accessibilityRole="button" accessibilityLabel="꼬마 수족관 엔딩 다시 보기" onPress={onEnding} style={styles.ending}><Text style={{ color: '#145F8A', fontSize: 20 }}>★ 엔딩 다시 보기</Text></Pressable>}
      </ScrollView>
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#008FCD', width: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  title: { color: 'white', textShadowColor: '#106D9B', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4, flexShrink: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingBottom: 40 },
  welcome: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 26, gap: 6 },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: '#E9FCFFF5', borderRadius: 30, borderWidth: 4, borderColor: 'white' },
  cards: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'center', gap: 16 },
  card: { alignItems: 'center', borderRadius: 32, paddingTop: 22, paddingBottom: 14, backgroundColor: '#E0FAFFE8', borderColor: '#D4FAFF', borderWidth: 3, marginBottom: 12, boxShadow: '0 7px 0 #0879B888' },
  current: { borderColor: '#FFE67D', backgroundColor: '#F4FFFFF2', boxShadow: '0 7px 0 #D1A944AA' },
  locked: { backgroundColor: '#C7E8EFBA', borderColor: '#C7E8EF' },
  number: { position: 'absolute', top: -18, backgroundColor: '#C2F7FC', borderColor: 'white', borderWidth: 3, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: '#165D90', fontSize: 25 },
  tank: { width: '88%', borderRadius: 28, overflow: 'hidden', backgroundColor: '#4ED4EE9C', borderColor: 'white', borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  waterline: { position: 'absolute', top: 8, left: 0, right: 0, height: 6, backgroundColor: '#D8FFFF' },
  shine: { position: 'absolute', top: 24, bottom: 24, left: 8, width: 8, borderRadius: 8, backgroundColor: '#FFFFFF88' },
  sand: { position: 'absolute', height: 24, bottom: -6, left: 0, right: 0, backgroundColor: '#FFDF8C', borderTopLeftRadius: 80, borderTopRightRadius: 40 },
  lock: { position: 'absolute', alignSelf: 'center' },
  guests: { flexDirection: 'row', gap: 4, marginTop: 10, marginBottom: 6 },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#35C9DC', borderColor: 'white', borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  ending: { marginTop: 16, padding: 16, borderRadius: 24, backgroundColor: '#FFF3C3', borderWidth: 3, borderColor: 'white' },
});
