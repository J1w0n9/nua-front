import { startPlay, type PlayRecorder } from '@/api/plays';

import { countItems, customerIndexFor, CUSTOMER_COUNT, ITEM_KINDS, isSuccess, orderFor, type Action, type State } from './game';

export type AquariumPlay = PlayRecorder<'fruitstore'> | null;

// One customer's order is one play; only the customer who finishes the stage marks it cleared.
export function trackAquariumPlay(previous: State, next: State, action: Action, play: AquariumPlay, stage: number): AquariumPlay {
  if (action.type === 'replay' || action.type === 'restart') {
    play?.finish(false);
    return null;
  }

  if (action.type === 'start') {
    play?.finish(false);
    return startPlay('fruitstore', String(stage));
  }

  if (previous.screen === 13 && next.screen !== 13) {
    const order = orderFor(previous);
    const delivered = countItems(previous.selected);
    play?.attempt(`customer-${customerIndexFor(previous) + 1}`, isSuccess(next.screen), {
      ordered: Object.fromEntries(ITEM_KINDS.filter((kind) => order[kind] > 0).map((kind) => [kind, order[kind]])),
      delivered_bundles: ITEM_KINDS.filter((kind) => delivered[kind] > 0).map((kind) => ({ kind, count: delivered[kind] }))
    });
  }

  if (next.totalServed > previous.totalServed) {
    play?.finish(next.totalServed % CUSTOMER_COUNT === 0);
    return null;
  }

  return play;
}
