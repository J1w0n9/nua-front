import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { FONT } from '@/theme';

export type QuizOptionState = 'idle' | 'correct' | 'wrong';

interface QuizOptionButtonProps {
  label: string;
  state: QuizOptionState;
  onPress: () => void;
}

/**
 * 뜻 퀴즈와 소리 퀴즈의 보기 버튼.
 * 틀린 보기는 빨간 테두리로 바뀌며 진동하듯 좌우로 흔들린 뒤 흐리게 비활성화되어 다시 누를 수 없다.
 */
export function QuizOptionButton({ label, state, onPress }: QuizOptionButtonProps) {
  const shake = useSharedValue(0);
  const wrong = state === 'wrong';

  useEffect(() => {
    if (!wrong) return;
    // 마지막 값을 0(제자리)으로 두어, 기기의 '동작 줄이기'로 애니메이션이 생략돼도 버튼이 제자리에 있다.
    shake.value = withSequence(
      withTiming(-12, { duration: 50 }),
      withTiming(12, { duration: 70 }),
      withTiming(-9, { duration: 60 }),
      withTiming(9, { duration: 60 }),
      withTiming(-4, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  }, [wrong, shake]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const borderColor = wrong ? '#FF5C5C' : state === 'correct' ? '#FF8A1F' : '#8FD0FF';

  return (
    <Animated.View style={shakeStyle}>
      <Pressable
        onPress={onPress}
        disabled={wrong}
        accessibilityLabel={label}
        accessibilityState={{ disabled: wrong }}
        style={{
          height: 64,
          borderRadius: 32,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: wrong ? '#FFE3E3' : 'white',
          borderWidth: 3,
          borderColor,
          // 흔들림이 끝난 뒤에도 '이건 아니야'가 보이도록 흐리게 둔다.
          opacity: wrong ? 0.5 : 1,
        }}
      >
        <Text style={{ fontSize: 20, fontFamily: FONT, color: '#1B3A6B' }}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}
