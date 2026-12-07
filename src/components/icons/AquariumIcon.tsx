import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import { SeaItem } from '@/games/fruitstore/PortraitArt';
import type { GameIconProps } from '@/games/types';

/** A sticker-style fishbowl using the same little fish as the game. */
export function AquariumIcon({ width = 64, height = 64 }: GameIconProps) {
  const id = useId();
  const bowl = 'M25 22C5 38 5 67 20 83Q31 94 50 94Q69 94 80 83C95 67 95 38 75 22Z';
  return <View testID="aquarium-game-icon" pointerEvents="none" accessible={false} style={{ width, height }}>
    <Svg width={width} height={height} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
      <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#C9FFFF" /><Stop offset=".5" stopColor="#69DFEF" /><Stop offset="1" stopColor="#29B5E0" /></LinearGradient></Defs>
      <Path d={bowl} fill="white" stroke="white" strokeWidth="8" strokeLinejoin="round" />
      <Path d={bowl} fill={`url(#${id})`} stroke="#258DBF" strokeWidth="2.5" />
      <Path d="M15 40Q32 35 50 40T85 40" fill="none" stroke="#E3FFFF" strokeWidth="2.5" opacity=".85" />
      <Path d="M17 76Q33 71 50 77T83 76Q76 90 50 91Q26 90 17 76Z" fill="#FFE6A3" />
      <Path d="M29 82Q19 74 25 65M30 81Q34 71 30 61M73 84Q82 76 78 69" fill="none" stroke="#29B899" strokeWidth="4" strokeLinecap="round" />
      <Path d="M30 79L30 68M74 81L78 75" fill="none" stroke="#B9F4B7" strokeWidth="1.5" strokeLinecap="round" />
      <Ellipse cx="37" cy="85" rx="5" ry="2.5" fill="#BCA7EC" /><Ellipse cx="64" cy="85" rx="4" ry="2" fill="#76C8D6" />
      <Circle cx="74" cy="32" r="4" fill="#D8FFFF" stroke="white" strokeWidth="1.5" /><Circle cx="66" cy="39" r="2" fill="white" />
    </Svg>
    <View style={{ position: 'absolute', left: width * .14, top: height * .32 }}><SeaItem kind="clownfish" size={Math.min(width, height) * .42} /></View>
    <View style={{ position: 'absolute', left: width * .56, top: height * .51 }}><SeaItem kind="fish" size={Math.min(width, height) * .29} /></View>
    <Svg width={width} height={height} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
      <Path d="M21 33Q15 42 15 54M15 62L17 68" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" opacity=".85" />
      <Ellipse cx="50" cy="19" rx="30" ry="9" fill="#66DDEB" stroke="white" strokeWidth="6" />
      <Ellipse cx="50" cy="17" rx="27" ry="6" fill="#DFFFFB" stroke="#299DBE" strokeWidth="2" />
      <Path d="M29 17Q50 11 71 17" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  </View>;
}
