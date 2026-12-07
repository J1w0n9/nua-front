import { Image, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

interface MartImagePlaceholderProps {
  imageSrc?: ImageSourcePropType;
  width: number;
  height: number;
  borderRadius?: number;
}

// 크기는 className 이 아니라 style 로 직접 준다. 웹(react-native-web)에서는 Image 에 준 className 크기가
// 적용되지 않아 그림이 원본 크기로 튀어나오기 때문이다.
export function MartImagePlaceholder({ imageSrc, width, height, borderRadius = 0 }: MartImagePlaceholderProps) {
  if (imageSrc) {
    return <Image source={imageSrc} resizeMode="contain" style={{ width, height, borderRadius }} />;
  }
  return <View style={{ width, height, borderRadius, backgroundColor: '#D1D5DB' }} />;
}
