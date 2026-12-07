import { Text, type TextProps } from 'react-native';
import { FONT } from '@/theme';

/** Jua ships as one regular face; avoid synthetic weights on game labels. */
export function GameText({ style, ...props }: TextProps) {
  return <Text {...props} style={[style, { fontFamily: FONT, fontWeight: 'normal' }]} />;
}
