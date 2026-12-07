import { Pressable, StyleSheet, View } from 'react-native';
import { OceanActionButton } from './OceanActionButton';
import { GlossyButton, OutlinedLabel } from './PortraitArt';

export function Button({ label, text, onPress, x, y, w = 252, h = 76, yellow = false, disabled = false }: { label: string; text: string; onPress: () => void; x: number; y: number; w?: number; h?: number; yellow?: boolean; disabled?: boolean }) {
  const icon = text === '‹' ? 'back' : text === '✓' ? 'confirm' : null;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [{ position: 'absolute', left: x, top: y, width: w, height: h }, { opacity: disabled && !icon ? .72 : 1, transform: [{ translateY: pressed ? 2 : 0 }, { scale: pressed ? .96 : 1 }] }]}>
    <View pointerEvents="none">{icon ? <OceanActionButton icon={icon} width={w} height={h} disabled={disabled} /> : <><GlossyButton width={w} height={h} yellow={yellow} /><View style={StyleSheet.absoluteFill}><OutlinedLabel text={text} width={w} height={h - 6} fontSize={text.length > 10 ? 22 : text.length > 7 ? 25 : 30} /></View></>}</View>
  </Pressable>;
}
