import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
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

  useEffect(() => {
    if (word && activeWord !== word) {
      startStage(word);
    }
  }, [word, activeWord, startStage]);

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
        <StageMeaningQuiz word={word} options={meaningOptions} onCorrect={advanceStep} />
      )}
      {stageStep === 'soundQuiz' && (
        <StageSoundQuiz word={soundWord} options={soundOptions} onCorrect={advanceStep} />
      )}
      {stageStep === 'assemble' && (
        <StageAssemble word={word} syllables={syllables} onCorrect={advanceStep} />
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
      </OceanBackground>
    </SafeAreaView>
  );
}
