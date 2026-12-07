# 꼬마 수족관 물품 스티커

사용자가 제공한 4x4 바다 스티커 이미지에서 선택한 다섯 종류만 분리했습니다.

- `shell.png`: 세 번째 행의 네 번째, 분홍 조개
- `pufferfish.png`: 첫 번째 행의 네 번째, 복어
- `clownfish.png`: 네 번째 행의 세 번째, 니모(흰동가리)
- `fish.png`: 세 번째 행의 두 번째, 파란 물고기
- `seaweed.png`: 네 번째 행의 첫 번째, 해초

꼬마 수족관의 SeaItem에서 사용하며, 물고기 두 종류는 게임 선택 어항 아이콘에도 사용합니다. 상어 캐릭터는 기존 그림을 유지합니다. 최종 물품 순서는 조개, 복어, 니모, 파란 물고기, 해초입니다. 원본의 표정과 장식을 포함합니다.

## 제작

내장 image_gen으로 배경만 투명화한 뒤 Node의 PNG 처리로 다섯 영역을 개별 PNG로 잘랐습니다. API/CLI 이미지 생성은 사용하지 않았습니다. 투명 알파는 그대로 보존했습니다.

사용한 프롬프트:

> Use case: background-extraction. Edit target: the supplied 4 by 4 sea sticker icon sheet. Remove ONLY the pale blue background to real alpha transparency. Preserve every one of the 16 original stickers faithfully, including faces, colors, white outlines, tiny bubbles and exclamation accents, shapes and expressions. Do not redesign or invent characters. Keep exactly the same 4x4 grid ordering: whale, starfish, turtle, pufferfish; shrimp, flatfish, jellyfish, crab; octopus, blue fish, seahorse, pink shell; seaweed, squid, clownfish, purple conch. Maintain generous transparent gutters between stickers so they can be separated into individual game item assets. No added words, border, checkerboard texture or backdrop. All sixteen complete icons fully visible, no clipping.
