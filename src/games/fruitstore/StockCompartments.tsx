import { View } from 'react-native';

/** One glass compartment per bundle; empty compartments keep their boundaries. */
export function StockCompartments({ slots }: { slots: readonly { x: number; y: number; w: number; h: number }[] }) {
  return <>{slots.map((slot, index) => <View key={index} testID={`aquarium-compartment-${index}`} pointerEvents="none" style={{ position: 'absolute', left: slot.x, top: slot.y, width: slot.w, height: slot.h, borderRadius: 15, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#E1FAFFCC', borderBottomWidth: 5, borderBottomColor: '#64D4E6' }} />)}</>;
}
