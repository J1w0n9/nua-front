import { useState } from 'react';
import { useRepairmanStore } from '@/store/useRepairmanStore';

import { useStageRouter } from '@/hooks/useStageRouter';

import type { GameSceneProps } from '../types';
import { PlayScreen } from './PlayScreen';
import { StageMap } from './StageMap';

export function RepairmanScene({ game }: GameSceneProps) {
  const [stageId, setStageId] = useState<number | null>(null);
  const { back } = useStageRouter();

  if (stageId === null) {
    return <StageMap accent={game.accent} onStart={id => { useRepairmanStore.getState().openStage(id); setStageId(id); }} onExit={back} />;
  }

  return <PlayScreen stageId={stageId} onExit={() => setStageId(null)} />;
}
