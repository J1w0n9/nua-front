import { GameBubble } from '@/components/GameBubble';
import { GameText } from '@/components/GameText';
import { FeedbackMotion } from './GameMotion';

const LINES: Record<number, { speaker: 'customer' | 'cashier'; text: string }> = {
  0: { speaker: 'customer', text: '안녕!' },
  1: { speaker: 'cashier', text: '어서 와!' },
  2: { speaker: 'cashier', text: '주문 받았어!' },
  5: { speaker: 'cashier', text: '같이 담자!' },
  6: { speaker: 'cashier', text: '같이 담자!' },
  13: { speaker: 'cashier', text: '여기 있어!' },
  23: { speaker: 'cashier', text: '또 만나!' },
};

/** Keep greetings beside the speaker; order reading and retry feedback keep their own space. */
export function ShopDialogue({ scene, wide, preview }: { scene: number; wide: boolean; preview: boolean }) {
  const line = LINES[scene];
  if (!line) return null;
  const customer = line.speaker === 'customer';
  const left = wide ? customer ? 760 : 325 : customer ? 220 : 25;
  const top = wide ? customer ? 230 : 185 : customer ? 280 : 252;
  const width = wide ? 210 : 160;
  return <FeedbackMotion key={`${line.speaker}-${line.text}`} preview={preview} style={{ position: 'absolute', left, top, width, height: 62 }}>
    <GameBubble label={`${customer ? '손님' : '점원'}: ${line.text}`} tail="bottom" style={{ width, height: 62 }}>
      <GameText testID={`shop-dialogue-${line.speaker}`} style={{ fontSize: wide ? 27 : 22, lineHeight: wide ? 34 : 29, color: '#176695' }}>{line.text}</GameText>
    </GameBubble>
  </FeedbackMotion>;
}
