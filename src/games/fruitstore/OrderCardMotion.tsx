import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, type ViewStyle } from 'react-native';

/** Reuses the existing card artwork, only animating the wireframe's entrance. */
export function OrderCardMotion({ children, style, preview }: { children: ReactNode; style: ViewStyle[]; preview: boolean }) {
  const offset = useRef(new Animated.Value(preview ? 0 : -650)).current;
  useEffect(() => {
    let disposed = false;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (disposed) return;
      if (preview || reduced) offset.setValue(0);
      else Animated.timing(offset, { toValue: 0, duration: 550, useNativeDriver: true }).start();
    });
    return () => { disposed = true; offset.stopAnimation(); };
  }, [offset, preview]);
  return <Animated.View style={[...style, { transform: [{ translateY: offset }] }]}>{children}</Animated.View>;
}
