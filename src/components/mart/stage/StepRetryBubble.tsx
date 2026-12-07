import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { COLORS, FONT, SHADOW, TEXT_SHADOW } from '@/theme';

/** 오답 반응이 화면에 머무는 시간(ms). */
export const STEP_RETRY_DURATION = 1100;

interface StepRetryBubbleProps {
  message?: string;
}

/**
 * 퀴즈에서 틀린 보기를 골랐을 때 잠깐 띄우는 "다시 해볼까?" 말풍선.
 * 정답 반응과 달리 화면을 덮지 않고 입력도 막지 않아, 아이가 바로 다른 보기를 다시 고를 수 있다.
 * 틀릴 때마다 새로 보여주려면 부모에서 key 를 바꿔 다시 마운트한다.
 */
export function StepRetryBubble({ message = '다시 해볼까?' }: StepRetryBubbleProps) {
  const [visible, setVisible] = useState(true);
  const pop = useSharedValue(0.4);
  const shake = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    // 마지막 값은 반드시 '보이는 상태'로 둔다. 기기의 '동작 줄이기'가 켜져 있으면 애니메이션이 바로
    // 마지막 값으로 가기 때문에, 투명으로 끝나면 아예 안 보인다. 사라지는 건 아래 타이머가 맡는다.
    opacity.value = withTiming(1, { duration: 120 });
    pop.value = withSpring(1, { damping: 8, stiffness: 200 });
    // 고개를 젓듯 좌우로 짧게 흔든다.
    shake.value = withSequence(
      withTiming(-10, { duration: 60 }),
      withTiming(10, { duration: 80 }),
      withTiming(-7, { duration: 70 }),
      withTiming(7, { duration: 70 }),
      withTiming(0, { duration: 60 })
    );
    const timer = setTimeout(() => setVisible(false), STEP_RETRY_DURATION);
    return () => clearTimeout(timer);
  }, [opacity, pop, shake]);

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: shake.value }, { scale: pop.value }],
  }));

  if (!visible) return null;

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        style={[
          SHADOW.card,
          {
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 28,
            backgroundColor: COLORS.oceanMid,
            borderWidth: 5,
            borderColor: COLORS.white,
          },
          bubbleStyle,
        ]}
      >
        <Text style={[TEXT_SHADOW, { fontFamily: FONT, fontSize: 34, color: COLORS.white }]}>{message}</Text>
      </Animated.View>
    </View>
  );
}
