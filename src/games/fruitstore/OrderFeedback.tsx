import { GameText as Text } from '@/components/GameText';
import { FeedbackMotion } from './GameMotion';
import { View } from 'react-native';
import { countItems, describeCounts, ITEM_KINDS, ITEM_NAMES, orderMatches, type Counts } from './game';
import { SeaItem } from './PortraitArt';

/** Show every kind's correction; equal totals can still contain the wrong kinds. */
export function OrderFeedback({ items, order, preview = false }: { items: readonly number[]; order: Counts; preview?: boolean }) {
  const correct = orderMatches(items, order);
  const counts = countItems(items);
  const differences = ITEM_KINDS.filter(kind => counts[kind] !== order[kind]);
  const excess = differences.some(kind => counts[kind] > order[kind]);
  const hint = correct ? '주문에 딱 맞아요. 고마워요!' : differences.map(kind => `${ITEM_NAMES[kind]} ${Math.abs(order[kind] - counts[kind])}개 ${counts[kind] > order[kind] ? '빼 주세요' : '더 담아 주세요'}`).join(', ');
  const height = correct ? 130 : Math.max(130, differences.length * 36 + 24);
  return <FeedbackMotion preview={preview} style={{ position: 'absolute', left: 165, top: 350 - height, width: 209, height }}><View testID={correct ? 'order-feedback-correct' : excess ? 'order-feedback-excess' : 'order-feedback-short'} accessible accessibilityLabel={hint} style={{ width: 209, height, borderRadius: 34, borderWidth: 4, borderColor: 'white', backgroundColor: correct ? '#DDFFF2' : '#FFF3CF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 #8BD4E8' }}>
    <View style={{ position: 'absolute', right: 38, bottom: -18, width: 23, height: 23, borderRadius: 12, borderWidth: 3, borderColor: 'white', backgroundColor: correct ? '#DDFFF2' : '#FFF3CF' }} />
    {correct ? <><Text style={{ color: '#20BFA0', fontSize: 48, lineHeight: 52 }}>✓</Text><View accessibilityLabel={describeCounts(order)} style={{ flexDirection: 'row' }}>{ITEM_KINDS.filter(kind => order[kind] > 0).map(kind => <SeaItem key={kind} kind={kind} size={35} />)}</View><Text testID="shop-customer-thanks" style={{ color: '#168C77', fontSize: 24, lineHeight: 28 }}>고마워!</Text></> : differences.map(kind => <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><SeaItem kind={kind} size={32} /><Text style={{ color: counts[kind] > order[kind] ? '#D75459' : '#148B83', fontSize: 25, fontWeight: '900' }}>{counts[kind] > order[kind] ? '−' : '+'} {Math.abs(order[kind] - counts[kind])}</Text></View>)}
  </View></FeedbackMotion>;
}
