import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Opaque enamel buttons: a porthole arrow and a gold approval badge. */
export function OceanActionButton({ icon, width, height, disabled }: { icon: 'back' | 'confirm'; width: number; height: number; disabled: boolean }) {
  const id = useId();
  const confirm = icon === 'confirm';
  const w = width / height * 96;
  const colors = disabled
    ? { top: '#DFE9DA', bottom: '#ADC9BF', edge: '#668F96', inner: '#F4FAE9', ink: '#698E8B', wave: '#91B8AF' }
    : confirm
      ? { top: '#FFF39A', bottom: '#FFB522', edge: '#D1771A', inner: '#FFF9CF', ink: '#008F85', wave: '#FFCD48' }
      : { top: '#7CFFF2', bottom: '#03ABD9', edge: '#146AB6', inner: '#C9FFF8', ink: '#1259AF', wave: '#16CBE4' };
  const glyph = confirm ? 'M29 48L43 62L68 33' : 'M53 29L33 48L53 67M35 48H68';
  return <Svg testID={`ocean-action-${icon}`} width={width} height={height} viewBox={`0 0 ${w} 96`}>
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor={colors.top} /><Stop offset="1" stopColor={colors.bottom} /></LinearGradient></Defs>
    <Rect x={5} y={10} width={w - 10} height={82} rx={41} fill={colors.edge} />
    <Rect x={3} y={3} width={w - 6} height={84} rx={42} fill="white" />
    <Rect x={9} y={9} width={w - 18} height={72} rx={36} fill={`url(#${id})`} stroke={colors.inner} strokeWidth={3} />
    <Path d={`M17 62Q${w / 2} 78 ${w - 17} 62Q${w - 25} 77 ${w / 2} 77Q25 77 17 62`} fill={colors.wave} />
    <Path d="M17 35Q22 18 40 16" fill="none" stroke="white" strokeWidth={6} strokeLinecap="round" opacity=".9" />
    <Circle cx={17} cy={47} r={3} fill="white" opacity=".85" />
    <Circle cx={w - 18} cy={61} r={4} fill={colors.inner} />
    <Circle cx={w - 15} cy={50} r={2} fill="white" />
    <G transform={`translate(${(w - 96) / 2} -2)`}>
      <Path d={glyph} transform="translate(0 3)" fill="none" stroke={colors.edge} strokeWidth={19} strokeLinecap="round" strokeLinejoin="round" opacity=".35" />
      <Path d={glyph} fill="none" stroke="white" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={glyph} fill="none" stroke={colors.ink} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={confirm ? 'M30 47L42 59' : 'M52 30L36 46'} fill="none" stroke={confirm ? '#62DDAB' : '#54B8F2'} strokeWidth={3} strokeLinecap="round" />
    </G>
  </Svg>;
}
