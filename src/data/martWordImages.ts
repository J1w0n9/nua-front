import type { ImageSourcePropType } from 'react-native';

// 마트 60단어 전체의 상품 아이콘(피그마 '글자 마트 · 상품 컴포넌트', src/assets/mart/products-icon).
const MART_WORD_IMAGES: Record<string, ImageSourcePropType> = {
  우유: require('../assets/mart/products-icon/milk.png'),
  오이: require('../assets/mart/products-icon/cucumber.png'),
  포도: require('../assets/mart/products-icon/grape.png'),
  두부: require('../assets/mart/products-icon/tofu.png'),
  고기: require('../assets/mart/products-icon/meat.png'),
  자두: require('../assets/mart/products-icon/plum.png'),
  가지: require('../assets/mart/products-icon/eggplant.png'),
  치즈: require('../assets/mart/products-icon/cheese.png'),
  사과: require('../assets/mart/products-icon/apple.png'),
  과자: require('../assets/mart/products-icon/snack.png'),
  배추: require('../assets/mart/products-icon/cabbage.png'),
  새우: require('../assets/mart/products-icon/shrimp.png'),
  바나나: require('../assets/mart/products-icon/banana.png'),
  토마토: require('../assets/mart/products-icon/tomato.png'),
  고구마: require('../assets/mart/products-icon/sweet_potato.png'),
  요거트: require('../assets/mart/products-icon/yogurt.png'),
  수박: require('../assets/mart/products-icon/watermelon.png'),
  당근: require('../assets/mart/products-icon/carrot.png'),
  김치: require('../assets/mart/products-icon/kimchi.png'),
  사탕: require('../assets/mart/products-icon/candy.png'),
  비누: require('../assets/mart/products-icon/soap.png'),
  휴지: require('../assets/mart/products-icon/tissue.png'),
  모자: require('../assets/mart/products-icon/hat.png'),
  바지: require('../assets/mart/products-icon/pants.png'),
  치마: require('../assets/mart/products-icon/skirt.png'),
  세제: require('../assets/mart/products-icon/detergent.png'),
  베개: require('../assets/mart/products-icon/pillow.png'),
  가위: require('../assets/mart/products-icon/scissors.png'),
  의자: require('../assets/mart/products-icon/chair.png'),
  수세미: require('../assets/mart/products-icon/scrubber.png'),
  바구니: require('../assets/mart/products-icon/basket.png'),
  기저귀: require('../assets/mart/products-icon/diaper.png'),
  칫솔: require('../assets/mart/products-icon/toothbrush.png'),
  치약: require('../assets/mart/products-icon/toothpaste.png'),
  수건: require('../assets/mart/products-icon/towel.png'),
  우산: require('../assets/mart/products-icon/umbrella.png'),
  양말: require('../assets/mart/products-icon/socks.png'),
  장갑: require('../assets/mart/products-icon/gloves.png'),
  거울: require('../assets/mart/products-icon/mirror.png'),
  그릇: require('../assets/mart/products-icon/bowl.png'),
  시계: require('../assets/mart/products-icon/clock.png'),
  라디오: require('../assets/mart/products-icon/radio.png'),
  카메라: require('../assets/mart/products-icon/camera.png'),
  마이크: require('../assets/mart/products-icon/mic.png'),
  스피커: require('../assets/mart/products-icon/speaker.png'),
  다리미: require('../assets/mart/products-icon/iron.png'),
  마우스: require('../assets/mart/products-icon/mouse.png'),
  키보드: require('../assets/mart/products-icon/keyboard.png'),
  게임기: require('../assets/mart/products-icon/game_console.png'),
  드라이기: require('../assets/mart/products-icon/hair_dryer.png'),
  전구: require('../assets/mart/products-icon/bulb.png'),
  밥솥: require('../assets/mart/products-icon/rice_cooker.png'),
  이어폰: require('../assets/mart/products-icon/earbuds.png'),
  리모컨: require('../assets/mart/products-icon/remote.png'),
  노트북: require('../assets/mart/products-icon/laptop.png'),
  선풍기: require('../assets/mart/products-icon/fan.png'),
  냉장고: require('../assets/mart/products-icon/fridge.png'),
  세탁기: require('../assets/mart/products-icon/washer.png'),
  청소기: require('../assets/mart/products-icon/vacuum.png'),
  전화기: require('../assets/mart/products-icon/phone.png'),
};

export function getMartWordImage(word: string): ImageSourcePropType | undefined {
  return MART_WORD_IMAGES[word];
}

// 피그마에서 가져온 아이콘. 자체 배경 타일이 그려져 있어 흰 타일 안에 작게 넣지 않고 타일 크기 그대로 보여준다.
const FIGMA_ICON_WORDS: ReadonlySet<string> = new Set([
  '두부', '자두', '요거트', '김치', '치마', '세제', '베개', '기저귀', '치약', '수건',
  '스피커', '다리미', '드라이기', '밥솥', '리모컨', '선풍기', '냉장고', '세탁기', '청소기',
]);

export function hasOwnIconBackground(word: string): boolean {
  return FIGMA_ICON_WORDS.has(word);
}
