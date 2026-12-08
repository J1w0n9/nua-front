import { useMartStore } from '@/store/useMartStore';
import { logLearningCheck, logLearningAction } from '@/store/useLearningStore';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useMartWordSound } from '@/hooks/useMartWordSound';
import { OceanSoundButton } from '../OceanCircleButton';
import { OceanProgressPill } from '../OceanDecor';
import { QuizOptionButton } from './QuizOptionButton';

interface StageSoundQuizProps {
  word: string;
  options: string[];
  onCorrect: () => void;
}

// 뜻·소리 익히기 5단계 중 세 번째("소리 퀴즈").
const STEP_INDEX = 2;
const STEP_COUNT = 5;

export function StageSoundQuiz({ word, options, onCorrect }: StageSoundQuizProps) {
  const [solved, setSolved] = useState(false);
  // 이미 고른 틀린 보기들. 다시 누를 수 없게 비활성화한다.
  const [wrongOptions, setWrongOptions] = useState<ReadonlySet<string>>(() => new Set());
  const playWordSound = useMartWordSound(word);

  useEffect(() => {
    playWordSound();
  }, [word]);

  function handleSelect(option: string) {
    if (solved || wrongOptions.has(option)) return;
    logLearningCheck(useMartStore.getState().taskId, { skill: `소리와 단어 연결: ${word}`, correct: option === word, key: option === word ? `${word}-StageSoundQuiz-correct` : undefined });
    useMartStore.getState().play?.attempt('sound', option === word, { step: 'sound', chosen: option, expected: word });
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
      {/* 소리 버튼은 화면 위쪽 끝, 보기는 아래쪽 끝에 붙지 않도록 남는 공간을 고르게 나눈다. */}
      <View className="flex-1 items-center justify-evenly py-6">
        <OceanSoundButton displaySize={120} onPress={() => { logLearningAction(useMartStore.getState().taskId, 'help'); playWordSound(); }} />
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
