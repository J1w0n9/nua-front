import { GameText as Text } from '@/components/GameText';
import Svg, { Path } from 'react-native-svg';

export type MartIconName =
  | 'back'
  | 'next'
  | 'sound'
  | 'book'
  | 'retry'
  | 'home'
  | 'check'
  | 'star'
  | 'hand'
  | 'lock';

const ICON_GLYPH: Record<MartIconName, string> = {
  back: '←',
  next: '→',
  sound: '♪',
  book: '책',
  retry: '↻',
  home: '⌂',
  check: '✓',
  star: '★',
  hand: '☞',
  lock: '⚿',
};

interface MartIconProps {
  name: MartIconName;
  size?: number;
}

export function MartIcon({ name, size = 24 }: MartIconProps) {
  if (name === 'book') return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 5Q6 1 2 4V20Q6 17 12 21Q18 17 22 20V4Q18 1 12 5Z M12 5V21" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" /></Svg>;
  return <Text style={{ fontSize: size, lineHeight: size }}>{ICON_GLYPH[name]}</Text>;
}
