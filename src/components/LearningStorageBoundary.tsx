import { useEffect, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { initializeLearning, retryLearningSave, subscribeLearningStorage, useLearningStore } from '@/store/useLearningStore';
import { FONT } from '@/theme';

export function LearningStorageBoundary({ children }: { children: ReactNode }) {
  const ready = useLearningStore(s => s.ready);
  const error = useLearningStore(s => s.error);
  useEffect(() => { void initializeLearning(); return subscribeLearningStorage(); }, []);
  return <View style={{ flex: 1 }}>
    {ready ? children : <View style={{ flex: 1, backgroundColor: '#DDF8FF', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT, color: '#163D83' }}>{error ? '기록을 보관하고 있어요. 다시 확인해 주세요.' : '기록을 불러오고 있어요'}</Text></View>}
    {error && <View style={{ position: 'absolute', bottom: 8, alignSelf: 'center', maxWidth: '95%', padding: 12, backgroundColor: '#FFF4DE', borderRadius: 16, borderColor: '#FFC85C', borderWidth: 2 }}>
      <Text style={{ fontFamily: FONT, color: '#634716' }}>학습 기록을 저장하지 못했어요. 앱을 닫기 전에 다시 시도해 주세요.</Text>
      <Pressable accessibilityRole="button" onPress={() => { void retryLearningSave(); }} style={{ padding: 12 }}><Text style={{ fontFamily: FONT, color: '#125F9E' }}>기록 저장 다시 시도</Text></Pressable>
    </View>}
  </View>;
}
