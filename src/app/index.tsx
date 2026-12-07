import { WalletBadge } from '@/components/WalletBadge';
import { Image, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeOceanLife } from '@/components/HomeOceanLife';
import { HomeGameIntro } from '@/components/HomeGameIntro';
import { GameSelector } from '@/components/GameSelector';
import { StageBackdrop } from '@/components/StageBackdrop';
import { GAMES } from '@/games';
import { useStageRouter } from '@/hooks/useStageRouter';
import { stageScale } from '@/stage';
import { COLORS } from '@/theme';
import { useHomeIntroStore } from '@/store/useHomeIntroStore';

export default function SelectorScreen() {
  const { go } = useStageRouter();
  const { width, height } = useWindowDimensions();
  const scale = stageScale(width, height);
  const introFinished = useHomeIntroStore(state => state.finished);
  const finishIntro = useHomeIntroStore(state => state.finish);

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.oceanDeep }}>
      <StageBackdrop />
      <HomeOceanLife />

      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <View className="flex-1 justify-center">
          {introFinished
            ? <GameSelector games={GAMES} onSelect={(game) => go(game.route)} />
            : <HomeGameIntro games={GAMES} onFinish={finishIntro} />}
        </View>
      </SafeAreaView>

      {introFinished && <View style={{ position: 'absolute', right: 16, top: 16 }}><WalletBadge onPress={() => go('/reports')} /></View>}
      <View pointerEvents="none" style={{ position: 'absolute', left: 20 * scale, top: 16 * scale }}>
        <Image source={require('../assets/shellstore/logo.png')} accessibilityLabel="nua" resizeMode="contain" style={{ width: 270 * scale, height: 115 * scale }} />
      </View>

    </View>
  );
}
