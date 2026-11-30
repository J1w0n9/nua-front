import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { COLORS, FONT, SHADOW, TEXT_SHADOW } from '@/theme';
import { OceanBigStar } from '../OceanDecor';

/** 클리어 반응이 화면에 머무는 시간(ms). 이 시간이 지나면 다음 단계로 넘어간다. */
export const STEP_CLEAR_DURATION = 1300;

interface StepClearOverlayProps {
  message?: string;
}

/** 스테이지 안의 한 단계를 맞혔을 때 잠깐 띄우는 클리어 반응. 화면 전체를 덮어 그동안 다른 입력을 막는다. */
export function StepClearOverlay({ message = '정답이야!' }: StepClearOverlayProps) {
  const backdrop = useSharedValue(0);
  const pop = useSharedValue(0.3);
  const starSpin = useSharedValue(-20);

  useEffect(() => {
    backdrop.value = withTiming(1, { duration: 180 });
    pop.value = withSequence(withSpring(1.15, { damping: 7, stiffness: 180 }), withSpring(1, { damping: 10 }));
    starSpin.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.back(2)) });
    // 사라질 때는 다음 단계 화면이 바로 이어지므로 따로 퇴장 애니메이션을 두지 않는다.
    backdrop.value = withDelay(STEP_CLEAR_DURATION - 200, withTiming(0, { duration: 200 }));
  }, [backdrop, pop, starSpin]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const starStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${starSpin.value}deg` }] }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(1, 88, 200, 0.45)',
        },
        backdropStyle,
      ]}
    >
      <Animated.View style={[{ alignItems: 'center' }, cardStyle]}>
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginBottom: -18, zIndex: 1 }, starStyle]}>
          <OceanBigStar size={64} />
          <OceanBigStar size={92} />
          <OceanBigStar size={64} />
        </Animated.View>
        <View
          style={[
            SHADOW.card,
            {
              paddingVertical: 22,
              paddingHorizontal: 44,
              borderRadius: 32,
              backgroundColor: COLORS.orange,
              borderWidth: 6,
              borderColor: COLORS.white,
            },
          ]}
        >
          <Text style={[TEXT_SHADOW, { fontFamily: FONT, fontSize: 44, color: COLORS.white }]}>{message}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
