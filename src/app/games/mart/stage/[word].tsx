import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStageRouter } from '@/hooks/useStageRouter';
import { OceanBackground } from '@/components/mart/OceanBackground';
import { OceanTopBar } from '@/components/mart/OceanTopBar';
import { StageAssemble } from '@/components/mart/stage/StageAssemble';
import { StageCorrectResult } from '@/components/mart/stage/StageCorrectResult';
import { StageMeaningQuiz } from '@/components/mart/stage/StageMeaningQuiz';
import { StageMeetWord } from '@/components/mart/stage/StageMeetWord';
import { StageReward } from '@/components/mart/stage/StageReward';
import { StageSoundQuiz } from '@/components/mart/stage/StageSoundQuiz';
import { STEP_CLEAR_DURATION, StepClearOverlay } from '@/components/mart/stage/StepClearOverlay';
import { buildWordSyllables, getWordCorner, getWordRow, pickQuizOptions, pickReviewWord } from '@/data/martWords';
import { MART_STAGE_STEPS } from '@/enums';
import { useMartStore } from '@/store/useMartStore';

const STAGE_TITLES: Record<(typeof MART_STAGE_STEPS)[number], 'mart' | 'word'> = {
  meetWord: 'word',
  meaningQuiz: 'mart',
  soundQuiz: 'mart',
  assemble: 'mart',
  correct: 'word',
  reward: 'word',
};

export default function MartStageScreen() {
  const { back } = useStageRouter();
  const { word } = useLocalSearchParams<{ word: string }>();
  const activeWord = useMartStore((state) => state.activeWord);
  const stageStep = useMartStore((state) => state.stageStep);
  const cornerStatus = useMartStore((state) => state.cornerStatus);
  const startStage = useMartStore((state) => state.startStage);
  const advanceStep = useMartStore((state) => state.advanceStep);
  const goBackStep = useMartStore((state) => state.goBackStep);
  const completeStage = useMartStore((state) => state.completeStage);

  const row = word ? getWordRow(word) : null;
  const syllables = useMemo(() => (word && row ? buildWordSyllables(word, row.blankRule) : []), [word, row]);
  const meaningOptions = useMemo(() => (word ? pickQuizOptions(word, 2) : []), [word]);
  // 소리 퀴즈는 지금 단어 대신 이미 배운 단어 중 하나를 무작위로 들려준다. 스테이지에 들어올 때
  // 한 번만 고르도록 completedWords를 구독하지 않고 그 시점 값을 읽는다.
  const soundWord = useMemo(
    () => (word ? pickReviewWord(word, useMartStore.getState().completedWords) : ''),
    [word]
  );
  const soundOptions = useMemo(() => (soundWord ? pickQuizOptions(soundWord, 2) : []), [soundWord]);

  // 퀴즈·조립 단계를 맞히면 클리어 반응을 잠깐 보여준 뒤 다음 단계로 넘어간다.
  const [clearing, setClearing] = useState(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (clearTimer.current) clearTimeout(clearTimer.current);
  }, []);

  function handleStepClear() {
    if (clearing) return;
    setClearing(true);
    clearTimer.current = setTimeout(() => {
      setClearing(false);
      advanceStep();
    }, STEP_CLEAR_DURATION);
  }

  useEffect(() => {
    if (word && activeWord !== word) {
      startStage(word);
    } else if (word) {
      useMartStore.getState().resumePlay();
    }
  }, [word, activeWord, startStage]);

  useEffect(() => () => useMartStore.getState().leaveStage(), []);

  if (!word || !row) return null;

  const title = STAGE_TITLES[stageStep] === 'mart' ? '마트' : word;
  const cornerCleared = cornerStatus[getWordCorner(word)] === 'completed';

  function handleBack() {
    if (stageStep === MART_STAGE_STEPS[0]) {
      back();
    } else {
      goBackStep();
    }
  }

  return (
    <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
      <OceanBackground>
        <OceanTopBar title={title} onBack={handleBack} />
        {stageStep === 'meetWord' && <StageMeetWord word={word} onNext={advanceStep} />}
      {stageStep === 'meaningQuiz' && (
        <StageMeaningQuiz word={word} options={meaningOptions} onCorrect={handleStepClear} />
      )}
      {stageStep === 'soundQuiz' && (
        <StageSoundQuiz word={soundWord} options={soundOptions} onCorrect={handleStepClear} />
      )}
      {stageStep === 'assemble' && (
        <StageAssemble word={word} syllables={syllables} onCorrect={handleStepClear} />
      )}
      {stageStep === 'correct' && (
        <StageCorrectResult
          word={word}
          onNext={() => {
            completeStage();
            advanceStep();
          }}
        />
      )}
      {stageStep === 'reward' && <StageReward word={word} cornerCleared={cornerCleared} />}
        {clearing ? <StepClearOverlay /> : null}
      </OceanBackground>
    </SafeAreaView>
  );
}
