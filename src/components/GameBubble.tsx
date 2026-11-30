import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

/** Picture-first guidance; the full instruction remains available to screen readers. */
export function GameBubble({ children, label, style, tail = 'right' }: { children: ReactNode; label: string; style?: StyleProp<ViewStyle>; tail?: 'right' | 'bottom' }) {
  return <View pointerEvents="none" accessible accessibilityLabel={label} style={[{ borderRadius: 26, borderWidth: 3, borderColor: 'white', backgroundColor: '#EEFCFFF5', alignItems: 'center', justifyContent: 'center', padding: 8, boxShadow: '0 4px 0 #65C7E1' }, style]}>
    <View style={[{ position: 'absolute', width: 18, height: 18, backgroundColor: '#EEFCFF', borderRightWidth: 3, borderBottomWidth: 3, borderColor: 'white', transform: [{ rotate: tail === 'right' ? '-45deg' : '45deg' }] }, tail === 'right' ? { right: -10, top: '55%' } : { bottom: -10, left: '65%' }]} />
    {children}
  </View>;
}
