import { useMartStore } from '@/store/useMartStore';
import { logLearningCheck } from '@/store/useLearningStore';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { getMartWordImage } from '@/data/martWordImages';
import { OceanProgressPill } from '../OceanDecor';
import { MartImagePlaceholder } from '../MartImagePlaceholder';
import { QuizOptionButton } from './QuizOptionButton';

interface StageMeaningQuizProps {
  word: string;
  options: string[];
  onCorrect: () => void;
}

// 뜻·소리 익히기 5단계 중 두 번째("뜻 퀴즈").
const STEP_INDEX = 1;
const STEP_COUNT = 5;

export function StageMeaningQuiz({ word, options, onCorrect }: StageMeaningQuizProps) {
  const [solved, setSolved] = useState(false);
  // 이미 고른 틀린 보기들. 다시 누를 수 없게 비활성화한다.
  const [wrongOptions, setWrongOptions] = useState<ReadonlySet<string>>(() => new Set());

  function handleSelect(option: string) {
    if (solved || wrongOptions.has(option)) return;
    logLearningCheck(useMartStore.getState().taskId, { skill: `그림과 단어 연결: ${word}`, correct: option === word, key: option === word ? `${word}-StageMeaningQuiz-correct` : undefined });
    useMartStore.getState().play?.attempt('meaning', option === word, { step: 'meaning', chosen: option, expected: word });
    if (option === word) {
      setSolved(true);
      onCorrect();
      return;
    }
    setWrongOptions((current) => new Set(current).add(option));
  }

  return (
    <>
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <OceanProgressPill stepIndex={STEP_INDEX} stepCount={STEP_COUNT} />
      </View>
      {/* 그림은 화면 위쪽 끝, 보기는 아래쪽 끝에 붙지 않도록 남는 공간을 고르게 나눈다. */}
      <View className="flex-1 items-center justify-evenly py-6">
        <View
          style={{
            width: 260,
            height: 230,
            borderRadius: 40,
            backgroundColor: 'rgba(255,255,255,0.94)',
            borderWidth: 5,
            borderColor: '#BFE3FF',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Svg width={186} height={186} style={{ position: 'absolute' }}>
            <Defs>
              <RadialGradient id="meaning-quiz-glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="white" />
                <Stop offset="1" stopColor="#9ED8FF" />
              </RadialGradient>
            </Defs>
            <Circle cx={93} cy={93} r={93} fill="url(#meaning-quiz-glow)" />
          </Svg>
          <MartImagePlaceholder imageSrc={getMartWordImage(word)} width={160} height={150} borderRadius={16} />
        </View>
        <View className="w-[280px] gap-3">
          {options.map((option) => (
            <QuizOptionButton
              key={option}
              label={option}
              state={wrongOptions.has(option) ? 'wrong' : solved && option === word ? 'correct' : 'idle'}
              onPress={() => handleSelect(option)}
            />
          ))}
        </View>
      </View>
    </>
  );
}
