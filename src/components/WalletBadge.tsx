import { Pressable, Text, View } from 'react-native';
import { Coin } from '@/games/fruitstore/PortraitArt';
import { balance, type LearningGame } from '@/learning/model';
import { useLearningStore } from '@/store/useLearningStore';
import { FONT } from '@/theme';

export function WalletBadge({ game, onPress, size = 22 }: { game?: LearningGame; onPress?: () => void; size?: number }) {
  const coins = useLearningStore(state => balance(state.data, game));
  const content = <><Coin size={size} /><Text style={{ color: '#153C84', fontFamily: FONT, fontSize: size }}>{coins}</Text></>;
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, borderRadius: 30, paddingHorizontal: 12, paddingVertical: 6, minHeight: 40, backgroundColor: '#ECFCFFF2', borderWidth: 2, borderColor: '#FFFFFF' };
  const label = `${game ? '게임' : '공통'} 지갑 ${coins}코인`;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`보호자 리포트, ${label}`} onPress={onPress} style={style}>{content}</Pressable> : <View testID={`wallet-${game || 'all'}`} accessible accessibilityLabel={label} style={style}>{content}</View>;
}
