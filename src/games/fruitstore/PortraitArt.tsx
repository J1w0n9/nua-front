import { countablePack } from './packLayout';
import { FONT } from '@/theme';
import { GameText as Text } from '@/components/GameText';
import { ITEM_KINDS, itemKind, type ItemKind, type Counts } from './game';
import { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

export const ART = {
  logo: require('../../assets/shellstore/logo.png'),
  ocean: require('../../assets/shellstore/ocean.png'),
  cashier: require('../../assets/shellstore/cashier.png'),
  customer: require('../../assets/characters/shell.png'),
};

/** Independent, state-driven graphics recreated from the flattened Figma artwork. */
export function Shell({ size = 48 }: { size?: number }) {
  const id = useId();
  return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFA1AB" /><Stop offset="1" stopColor="#FF354F" /></LinearGradient></Defs>
    <Path d="M27 53C17 50 3 36 4 26Q4 15 15 19Q13 8 25 12Q31 1 39 11Q51 7 52 19Q63 17 61 29Q58 43 39 53L42 58Q32 62 22 58Z" stroke="white" strokeWidth="6" strokeLinejoin="round" fill="white" />
    <Path d="M27 53C17 50 3 36 4 26Q4 15 15 19Q13 8 25 12Q31 1 39 11Q51 7 52 19Q63 17 61 29Q58 43 39 53L42 58Q32 62 22 58Z" stroke="#E52E48" strokeWidth="2.4" strokeLinejoin="round" fill={`url(#${id})`} />
    <Path d="M28 51L15 22M31 50L25 15M34 50L39 15M37 51L52 23" stroke="#E73B50" strokeWidth="3" strokeLinecap="round" />
    <Ellipse cx="29" cy="15" rx="4" ry="3" fill="white" opacity=".85" /><Ellipse cx="13" cy="25" rx="3" ry="4" fill="white" opacity=".8" />
  </Svg>;
}

// Only in-game merchandise uses these stickers; home icons and sharks keep their artwork.
const ITEM_ART: Record<ItemKind, number> = {
  shell: require('../../assets/shellstore/items/shell.png'),
  pufferfish: require('../../assets/shellstore/items/pufferfish.png'),
  clownfish: require('../../assets/shellstore/items/clownfish.png'),
  fish: require('../../assets/shellstore/items/fish.png'),
  seaweed: require('../../assets/shellstore/items/seaweed.png'),
};

/** Distinct silhouettes as well as colors help children recognize each kind. */
export function SeaItem({ kind, size = 48 }: { kind: ItemKind; size?: number }) {
  return <Image testID="sea-item-image" source={ITEM_ART[kind]} style={{ width: size, height: size }} resizeMode="contain" accessible={false} />;
}

export function ItemCounts({ counts, size = 28 }: { counts: Counts; size?: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>{ITEM_KINDS.filter(kind => counts[kind] > 0).map(kind => <View key={kind} style={{ alignItems: 'center' }}><SeaItem kind={kind} size={size} /><Text style={{ color: '#143A9F', fontSize: size * .55, fontWeight: '900' }}>×{counts[kind]}</Text></View>)}</View>;
}

export function ShellPack({ count, items, width = 94, height = 58, badge = false, separated = false, stock = false }: { count: number; items?: readonly number[]; width?: number; height?: number; badge?: boolean; separated?: boolean; stock?: boolean }) {
  const n = Math.max(0, count);
  if (stock && n <= 6) {
    return <View pointerEvents="none" style={{ width, height }}>{countablePack(n, width, height).map(({ x, y, size }, i) =>
      <View key={items?.[i] ?? i} style={{ position: 'absolute', left: x, top: y }}><SeaItem kind={items ? itemKind(items[i]) : 'shell'} size={size} /></View>
    )}</View>;
  }
  if (separated) {
    const columns = Math.min(n, n > 9 ? 5 : 3);
    const rows = Math.ceil(n / Math.max(1, columns));
    const gap = 3;
    const size = Math.min(38, (width - (columns - 1) * gap) / Math.max(1, columns), (height - (rows - 1) * gap) / Math.max(1, rows));
    return <View pointerEvents="none" style={{ width, height }}>
      {Array.from({ length: n }, (_, i) => {
        const row = Math.floor(i / columns);
        const cells = Math.min(columns, n - row * columns);
        return <View key={i} style={{ position: 'absolute', left: (width - cells * size - (cells - 1) * gap) / 2 + (i % columns) * (size + gap), top: height - rows * size - (rows - 1) * gap + row * (size + gap) }}><SeaItem kind={items ? itemKind(items[i]) : 'shell'} size={size} /></View>;
      })}
    </View>;
  }
  const rows = Math.ceil(n / 5);
  const size = Math.min(48, width / (Math.min(Math.max(n, 1), 5) * .62 + .38), (height - (badge ? 15 : 0)) / (1 + .58 * Math.max(0, rows - 1)));
  return <View pointerEvents="none" style={{ width, height }}>
    {Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / 5);
      const rowCount = Math.min(5, n - row * 5);
      const step = Math.min(size * .62, (width - size) / Math.max(1, rowCount - 1));
      return <View key={i} style={{ position: 'absolute', left: (width - size - step * (rowCount - 1)) / 2 + (i % 5) * step, top: row * (size * .58), transform: [{ rotate: `${((i % 3) - 1) * 9}deg` }] }}><SeaItem kind={items ? itemKind(items[i]) : 'shell'} size={size} /></View>;
    })}
    {badge && <View style={{ position: 'absolute', bottom: 0, alignSelf: 'center' }}><OutlinedLabel text={`×${count}`} width={48} height={23} fontSize={19} pill /></View>}
  </View>;
}

export function OutlinedLabel({ text, width, height, fontSize = 28, fill = '#FFF', stroke = '#1440AE', pill = false }: { text: string; width: number; height: number; fontSize?: number; fill?: string; stroke?: string; pill?: boolean }) {
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    {pill && <Rect x="1" y="1" width={width - 2} height={height - 2} rx={height / 2} fill="#F4FEFF" stroke="#009EE8" strokeWidth="1.5" />}
    <SvgText x={width / 2} y={height / 2 + fontSize * .35} textAnchor="middle" fontFamily={FONT} fontWeight="normal" fontSize={fontSize} fill={pill ? '#132E88' : fill} stroke={pill ? 'none' : stroke} strokeWidth={pill ? 0 : 4} strokeLinejoin="round">{text}</SvgText>
    {!pill && <SvgText x={width / 2} y={height / 2 + fontSize * .35} textAnchor="middle" fontFamily={FONT} fontWeight="normal" fontSize={fontSize} fill={fill}>{text}</SvgText>}
  </Svg>;
}

export function GlossyButton({ width, height, yellow = false }: { width: number; height: number; yellow?: boolean }) {
  const id = useId();
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor={yellow ? '#FFF244' : '#8CFFFF'} /><Stop offset=".4" stopColor={yellow ? '#FFE213' : '#03F2F0'} /><Stop offset="1" stopColor={yellow ? '#FFB500' : '#00A8F5'} /></LinearGradient></Defs>
    <Rect x="3" y="6" width={width - 6} height={height - 8} rx={height / 2} fill={yellow ? '#FF741B' : '#2260CB'} />
    <Rect x="3" y="2" width={width - 6} height={height - 9} rx={height / 2} fill={`url(#${id})`} stroke="white" strokeWidth="4" />
    <Rect x="9" y="8" width={width - 18} height={height - 21} rx={(height - 18) / 2} fill="none" stroke={yellow ? '#FFF790' : '#7CFAFF'} strokeWidth="2" />
    <Ellipse cx="25" cy="18" rx="9" ry="4" fill="white" transform="rotate(-30 25 18)" /><Circle cx="15" cy="30" r="3" fill="white" />
  </Svg>;
}

export function Coin({ size = 32 }: { size?: number }) {
  const id = useId();
  return <Svg width={size} height={size} viewBox="0 0 40 40"><Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFF074" /><Stop offset="1" stopColor="#FF9900" /></LinearGradient></Defs><Circle cx="20" cy="20" r="18" fill="#FFB600" stroke="#B65B09" strokeWidth="2.5" /><Circle cx="20" cy="20" r="14" fill={`url(#${id})`} stroke="#FFF192" strokeWidth="2" /><Path d="M20 9L24 16L31 17L26 23L27 30L20 27L13 30L14 23L9 17L16 16Z" fill="#FFBE23" stroke="#FFF58B" strokeWidth="1.5" /></Svg>;
}

export function AquariumArt() {
  const id = useId();
  return <Svg testID="shell-stock-shelf" width={360} height={276} viewBox="0 0 360 276">
    <Defs>
      <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#C5FFFF" stopOpacity=".64" /><Stop offset=".5" stopColor="#5EE7F4" stopOpacity=".4" /><Stop offset="1" stopColor="#0E97D5" stopOpacity=".65" /></LinearGradient>
      <LinearGradient id={id + '-sand'} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFF1BF" /><Stop offset="1" stopColor="#E8C98B" /></LinearGradient>
    </Defs>
    <Rect x="12" y="8" width="336" height="258" rx="29" fill={`url(#${id})`} stroke="#E5FFFF" strokeWidth="6" />
    <Path d="M18 27Q55 23 91 27T163 27T235 27T342 27" fill="none" stroke="#D9FFFF" strokeWidth="3" opacity=".8" />
    <Path d="M19 253Q71 245 120 252T220 253T341 251V250Q341 264 321 264H39Q19 264 19 253Z" fill={`url(#${id}-sand)`} />
    <Path d="M34 259Q28 245 35 232M35 251Q44 242 39 235M326 260Q337 240 328 224M330 247Q317 241 322 232" fill="none" stroke="#42BBA3" strokeWidth="5" strokeLinecap="round" opacity=".8" />
    {[[49,257,7],[76,260,5],[113,257,6],[179,260,8],[238,257,5],[288,260,7],[312,255,5]].map(([x,y,r], i) => <Ellipse key={x} cx={x} cy={y} rx={r} ry={r * .55} fill={['#BEB5EB', '#83C9D7', '#F3D495'][i % 3]} />)}
    <Path d="M28 86V48Q28 23 49 23H118M28 106V125M330 71V150" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" opacity=".6" />
    <Rect x="12" y="8" width="336" height="15" rx="7" fill="#AFF7F8" stroke="#F0FFFF" strokeWidth="3" />
    <Path d="M31 13H329" stroke="white" strokeWidth="2" strokeLinecap="round" />
    <Path d="M38 269H322" stroke="#64C5DF" strokeWidth="8" strokeLinecap="round" />
    {[[27,177,4],[335,110,5],[22,156,2.5],[337,91,2.5]].map(([x,y,r]) => <Circle key={y} cx={x} cy={y} r={r} fill="#D9FFFF22" stroke="#ECFFFF" strokeWidth="1.3" />)}
  </Svg>;
}

export function CounterArt({ width = 300, height = 112 }: { width?: number; height?: number }) {
  const id = useId();
  return <Svg width={width} height={height} viewBox="0 0 300 112">
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#A491FF" /><Stop offset="1" stopColor="#7146F5" /></LinearGradient></Defs>
    <Rect x="5" y="12" width="290" height="94" rx="22" fill={`url(#${id})`} stroke="#FFF6DA" strokeWidth="4" />
    <Path d="M8 77Q40 55 73 77T143 77T213 77T292 76" fill="none" stroke="#C1A4FF" strokeWidth="9" opacity=".8" />
    <Rect x="3" y="4" width="294" height="23" rx="12" fill="#32C8F1" stroke="#DDFFFF" strokeWidth="4" /><Path d="M20 9H280" stroke="white" strokeWidth="4" strokeLinecap="round" />
    <Ellipse cx="149" cy="64" rx="22" ry="15" fill="#DCD4FF" /><Path d="M166 64L185 48V80Z" fill="#DCD4FF" /><Circle cx="140" cy="61" r="3" fill="#8D79E9" />
    {[80,101,209,229].map((x,i)=><Circle key={x} cx={x} cy={49 + (i % 2) * 27} r="5" fill="#DCD4FF" />)}
  </Svg>;
}

export function Register() {
  return <Svg width={66} height={63} viewBox="0 0 66 63"><Rect x="28" y="38" width="10" height="18" rx="3" fill="#4585CE" /><Rect x="12" y="52" width="44" height="7" rx="3" fill="#66ACED" /><Rect x="3" y="3" width="60" height="42" rx="8" fill="#8BB6FF" stroke="#E7FFFF" strokeWidth="3" /><Rect x="8" y="8" width="50" height="30" rx="5" fill="#3262B0" /><Ellipse cx="30" cy="23" rx="12" ry="8" fill="#66A7FF" /><Path d="M39 23L50 14V32Z" fill="#66A7FF" /></Svg>;
}

export function BasketArt({ count, items, width = 130, height = 94, showCount = true }: { count: number; items?: readonly number[]; width?: number; height?: number; showCount?: boolean }) {
  const id = useId();
  return <View testID="shell-water-bag" style={{ width, height }} pointerEvents="none">
    <Svg width={width} height={height} viewBox="0 0 130 94" style={StyleSheet.absoluteFill}>
      <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#F1FFFF" stopOpacity=".65" /><Stop offset="1" stopColor="#8EE8F5" stopOpacity=".35" /></LinearGradient></Defs>
      <Path d="M42 4Q64 13 88 4L81 25Q109 43 116 68Q122 88 103 90H27Q9 88 14 68Q20 43 49 25Z" fill={`url(#${id})`} stroke="#EDFFFF" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M23 49Q43 45 65 50T108 49L115 69Q120 86 102 87H28Q11 85 17 68Z" fill="#66E1ED" fillOpacity=".6" />
      <Path d="M23 49Q43 45 65 50T108 49" fill="none" stroke="#CAFFFF" strokeWidth="2" />
      <Path d="M47 8L55 23M82 8L75 23M65 11V22" stroke="#C1F4FD" strokeWidth="2" strokeLinecap="round" />
    </Svg>
    <View style={{ position: 'absolute', top: height * .36, left: width * .2 }}><ShellPack count={count} items={items} width={width * .6} height={height * .43} separated badge={false} /></View>
    <Svg width={width} height={height} viewBox="0 0 130 94" style={StyleSheet.absoluteFill}>
      <Path d="M48 25Q65 29 82 25" fill="none" stroke="#F5C748" strokeWidth="5" strokeLinecap="round" />
      <Path d="M80 25Q97 14 95 27Q91 35 80 25L93 36" fill="none" stroke="#FFE58A" strokeWidth="3" strokeLinecap="round" />
      <Path d="M37 37Q25 49 22 64M21 72Q20 80 28 82M105 59L109 72" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".8" />
      <Path d="M21 83L34 76M109 83L97 77" stroke="#C9F4FF" strokeWidth="2" strokeLinecap="round" />
    </Svg>
    {showCount && <View style={{ position: 'absolute', left: (width - 36) / 2, top: height - 22 }}><OutlinedLabel text={String(count)} width={36} height={22} fontSize={19} pill /></View>}
  </View>;
}

const CUSTOMER_ART = [ART.customer, require('../../assets/shellstore/customers/overalls.png'), require('../../assets/shellstore/customers/stripes.png')] as const;
export function Character({ kind, width, height, customerIndex = 0 }: { kind: 'cashier' | 'customer'; width: number; height: number; customerIndex?: number }) {
  const index = Math.min(CUSTOMER_ART.length - 1, Math.max(0, customerIndex));
  return <Image testID={kind === 'customer' ? `aquarium-customer-${index}` : undefined} source={kind === 'customer' ? CUSTOMER_ART[index] : ART.cashier} resizeMode="contain" style={{ width, height }} />;
}

export function Logo() {
  return <Image source={ART.logo} resizeMode="contain" style={{ width: 310, height: 140 }} />;
}

export function GroundShadow({ width, height }: { width: number; height: number }) {
  return <Svg width={width} height={height}><Ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} fill="#9C743B" opacity={.22} /></Svg>;
}
