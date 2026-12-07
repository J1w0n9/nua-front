import { GameCharacter } from '@/components/GameCharacter';
import { CompletedModel } from './CompletedModel';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Path, Svg } from 'react-native-svg';

import { GamePiece } from '@/components/GamePiece';
import { StageBackdrop } from '@/components/StageBackdrop';
import { WorkshopHeader, WorkshopWater } from './WorkshopDecor';
import { PieceGraphic } from '@/components/PieceGraphic';
import { pickPiece } from '@/games/repairman/game/hit';
import {
  createWorld,
  grabBody,
  holdBody,
  placeBody,
  releaseBody,
  setBodyAngle,
  setBodyFlipped,
  stepWorld,
  visualCenter
} from '@/games/repairman/game/physics';
import { piecePolygon } from '@/games/repairman/game/shapes';
import { buildPuzzle, findStage, PIECE_PAD, puzzleScale, SNAP_RADIUS, tiltFor } from '@/games/repairman/game/stages';
import { Piece } from '@/games/repairman/game/types';
import { useRepairmanStore } from '@/store/useRepairmanStore';
import { stageScale } from '@/stage';
import { COLORS, FONT } from '@/theme';



const FIXED_STEP = 16.666;
const FLIP_HOLD = 200;

type PlayScreenProps = {
  stageId: number;
  onExit: () => void;
};

// TEMP: 안드로이드 제스처 진단용 계측. 원인 확정 후 제거한다.
const PROBE: Record<string, number> = {
  tick: 0, ctl: 0, ctlFin: 0, tapEnd: 0, tapFin: 0, hold: 0,
  raw: 0, begin: 0, start: 0, update: 0, end: 0,
  wPick: -1, wN: -1, wX: -1, wY: -1, wS: -1, evX: -1, evY: -1,
  jPick: -1, jN: -1, jX: -1, jY: -1, jtap: -1
};

function probeHit(key: string, value?: number) {
  PROBE[key] = value === undefined ? (PROBE[key] ?? 0) + 1 : value;
}

function probeLine(keys: string[]) {
  return keys.map((key) => `${key}:${PROBE[key]}`).join(' ');
}

function GestureProbe() {
  const [text, setText] = useState('probe');

  useEffect(() => {
    const id = setInterval(() => {
      PROBE.tick += 1;
      setText(
        probeLine(['tick', 'ctl', 'ctlFin', 'tapEnd', 'tapFin', 'hold', 'raw', 'begin', 'start', 'update', 'end']) +
          '\n' +
          probeLine(['wPick', 'wN', 'wX', 'wY', 'wS', 'evX', 'evY', 'jPick', 'jN', 'jX', 'jY', 'jtap'])
      );
    }, 500);

    return () => clearInterval(id);
  }, []);

  return (
    <Text
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 2,
        right: 4,
        zIndex: 50,
        fontSize: 9,
        color: '#000000',
        backgroundColor: '#FFFFFFCC',
        paddingHorizontal: 4,
        paddingVertical: 2
      }}
    >
      {text}
    </Text>
  );
}

export function PlayScreen(props: PlayScreenProps) {
  const [round, setRound] = useState(0);
  return <PlayRound key={`${props.stageId}-${round}`} {...props} onRestart={() => setRound(value => value + 1)} />;
}

function PlayRound({ stageId, onExit, onRestart }: PlayScreenProps & { onRestart: () => void }) {
  const stage = useMemo(() => findStage(stageId), [stageId]);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const scale = stageScale(windowWidth, windowHeight);
  const size = useMemo(() => {
    const width = Math.round(Math.max(320, Math.min(windowWidth - 32 * scale, Math.max(620 * scale, windowWidth * .68))));
    const height = Math.round(Math.max(220, windowHeight - 260 * scale));
    return { width, height };
  }, [windowWidth, windowHeight, scale]);


  const storedStage = useRepairmanStore((state) => state.stageId);
  const placed = useRepairmanStore((state) => state.placed);
  const turns = useRepairmanStore((state) => state.turns);
  const flipped = useRepairmanStore((state) => state.flipped);
  const snaps = useRepairmanStore((state) => state.snaps);
  const misses = useRepairmanStore((state) => state.misses);
  const openStage = useRepairmanStore((state) => state.openStage);
  const snap = useRepairmanStore((state) => state.snap);
  const unsnap = useRepairmanStore((state) => state.unsnap);
  const rotate = useRepairmanStore((state) => state.rotate);
  const flip = useRepairmanStore((state) => state.flip);
  const miss = useRepairmanStore((state) => state.miss);
  const reset = useRepairmanStore((state) => state.reset);

  useEffect(() => {
    if (storedStage !== stageId) {
      openStage(stageId);
    }
  }, [stageId, storedStage, openStage]);

  const puzzle = useMemo(() => buildPuzzle(stage, size), [stage, size]);
  const snapRadius = SNAP_RADIUS * puzzleScale(size);
  const pieces = puzzle.pieces;
  const placedCount = pieces.filter((piece) => placed[piece.id]).length;
  const completed = placedCount === pieces.length;

  const worldRef = useRef<ReturnType<typeof createWorld> | null>(null);
  const placedRef = useRef(placed);
  const turnsRef = useRef(turns);
  const flippedRef = useRef(flipped);
  // pick 판정은 이 JS 미러로만 한다. hits shared value 는 렌더용이고, 매 프레임 갈아끼우는
  // 도중에 읽으면 길이가 모자란 배열이 잡혀 pick 이 조각을 놓친다.
  const geometryRef = useRef<number[]>([]);

  placedRef.current = placed;
  turnsRef.current = turns;
  flippedRef.current = flipped;

  const hits = useSharedValue<number[]>([]);
  const activeIndex = useSharedValue(-1);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const grabDX = useSharedValue(0);
  const grabDY = useSharedValue(0);

  const shapes = useMemo(
    () =>
      pieces.map((piece) => {
        const flat: number[] = [];

        for (const point of piecePolygon(piece)) {
          flat.push(point.x, point.y);
        }

        return flat;
      }),
    [pieces]
  );

  const sizes = useMemo(() => pieces.map((piece) => [piece.width, piece.height]), [pieces]);
  const placedFlags = useMemo(
    () => pieces.map((piece) => Boolean(placed[piece.id])),
    [pieces, placed]
  );

  const buildGeometry = useCallback(
    (centers?: (index: number) => { x: number; y: number }) => {
      const next: number[] = [];

      pieces.forEach((piece, index) => {
        const center = centers
          ? centers(index)
          : { x: piece.start.x + piece.width / 2, y: piece.start.y + piece.height / 2 };

        next.push(
          center.x,
          center.y,
          (turnsRef.current[piece.id] ?? 0) * 90,
          flippedRef.current[piece.id] ? -1 : 1
        );
      });

      return next;
    },
    [pieces]
  );

  const readGeometry = useCallback(() => {
    if (geometryRef.current.length !== pieces.length * 4) {
      geometryRef.current = buildGeometry();
    }

    return geometryRef.current;
  }, [buildGeometry, pieces.length]);

  useEffect(() => {
    const next = buildGeometry();

    geometryRef.current = next;
    hits.value = next;
  }, [buildGeometry, hits]);

  useEffect(() => {
    const next = buildGeometry();

    geometryRef.current = next;
    hits.value = next;
  }, [turns, flipped, buildGeometry, hits]);

  useEffect(() => {
    const world = createWorld(pieces, size, flippedRef.current, puzzle.pedestal);
    worldRef.current = world;
    const frozen = new Set<string>();
    let frame = 0;
    let last = Date.now();
    let accumulator = 0;
    let lastActive = -1;

    const loop = () => {
      const now = Date.now();
      accumulator += Math.min(50, Math.max(0, now - last));
      last = now;

      for (const piece of pieces) {
        const isPlaced = placedRef.current[piece.id] ?? false;
        const centerX = piece.slot.x + piece.width / 2;
        const centerY = piece.slot.y + piece.height / 2;

        if (isPlaced && !frozen.has(piece.id)) {
          placeBody(world, piece.id, centerX, centerY);
          frozen.add(piece.id);
        } else if (!isPlaced && frozen.has(piece.id)) {
          releaseBody(world, piece.id, centerX, centerY);
          frozen.delete(piece.id);
        }
      }

      const active = activeIndex.value;

      if (active !== lastActive) {
        if (active >= 0 && active < pieces.length && !placedRef.current[pieces[active].id]) {
          grabBody(world, pieces[active].id);
        }

        lastActive = active;
      }

      if (active >= 0 && active < pieces.length && !placedRef.current[pieces[active].id]) {
        holdBody(world, pieces[active].id, touchX.value - grabDX.value, touchY.value - grabDY.value);
      }

      let steps = 0;

      while (accumulator >= FIXED_STEP && steps < 3) {
        stepWorld(world, FIXED_STEP);
        accumulator -= FIXED_STEP;
        steps += 1;
      }

      pieces.forEach((piece, index) => {
        const entry = world.entries[piece.id];
        const targetFlip = Boolean(flippedRef.current[piece.id]);

        if (entry.flipped !== targetFlip) {
          setBodyFlipped(world, piece, targetFlip);
        }

        const targetAngle =
          (turnsRef.current[piece.id] ?? 0) * 90 +
          (placedRef.current[piece.id] ? 0 : tiltFor(index));

        if (Math.abs(world.entries[piece.id].angle - targetAngle) > 0.01) {
          setBodyAngle(world, piece.id, targetAngle);
        }
      });

      const next: number[] = new Array(pieces.length * 4);

      pieces.forEach((piece, index) => {
        if (placedRef.current[piece.id]) {
          next[index * 4] = piece.slot.x + piece.width / 2;
          next[index * 4 + 1] = piece.slot.y + piece.height / 2;
        } else {
          const center = visualCenter(world, piece.id);
          next[index * 4] = center.x;
          next[index * 4 + 1] = center.y;
        }

        next[index * 4 + 2] = (turnsRef.current[piece.id] ?? 0) * 90;
        next[index * 4 + 3] = flippedRef.current[piece.id] ? -1 : 1;
      });

      const previous = geometryRef.current;
      let changed = previous.length !== next.length;

      for (let i = 0; !changed && i < next.length; i += 1) {
        if (previous[i] === undefined || Math.abs(previous[i] - next[i]) > 0.01) {
          changed = true;
        }
      }

      if (changed) {
        geometryRef.current = next;
        hits.value = next;
      }
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      worldRef.current = null;
    };
  }, [pieces, size, puzzle.pedestal, hits, activeIndex, touchX, touchY, grabDX, grabDY]);

  const finishDrag = useCallback(
    (index: number, centerX: number, centerY: number) => {
      const piece = pieces[index];

      if (!piece) {
        return;
      }

      const world = worldRef.current;
      const targetX = piece.slot.x + piece.width / 2;
      const targetY = piece.slot.y + piece.height / 2;
      const distance = Math.hypot(centerX - targetX, centerY - targetY);
      const orientation = (turns[piece.id] ?? 0) % 4;
      const aligned = piece.symmetry[orientation * 2 + (flipped[piece.id] ? 1 : 0)] ?? false;
      const blocked = Boolean(piece.requires && !placed[piece.requires]);

      if (distance <= snapRadius && aligned && !blocked) {
        snap(piece.id);
        return;
      }

      if (world) {
        releaseBody(world, piece.id, centerX, centerY);
      }

      miss();
    },
    [flipped, miss, pieces, placed, snap, stage.flip, stage.rotate, turns]
  );

  const handleTapIndex = useCallback(
    (index: number) => {
      const piece = pieces[index];

      if (!piece) {
        return;
      }

      if (placed[piece.id]) {
        unsnap(piece.id);
        return;
      }

      if (stage.rotate) {
        rotate(piece.id);
      }
    },
    [placed, pieces, rotate, stage.rotate, unsnap]
  );

  const handleHoldIndex = useCallback(
    (index: number) => {
      const piece = pieces[index];

      if (!piece || placed[piece.id]) {
        return;
      }

      if (stage.flip) {
        flip(piece.id);
      }
    },
    [flip, placed, pieces, stage.flip]
  );

  // TEMP: pick 을 JS 스레드(권위 있는 hits)에서 수행하고, UI 스레드 판정과 나란히 기록한다.
  const probeGrab = useCallback(
    (x: number, y: number) => {
      const values = readGeometry();
      const index = pickPiece(values, shapes, sizes, x, y);

      probeHit('jPick', index);
      probeHit('jN', values.length);
      probeHit('jX', values[0] ?? -1);
      probeHit('jY', values[1] ?? -1);

      if (index < 0 || placedFlags[index]) {
        activeIndex.value = -1;
        return;
      }

      const halfWidth = sizes[index][0] / 2;
      const halfHeight = sizes[index][1] / 2;
      const startX = Math.min(size.width - halfWidth - 2, Math.max(halfWidth + 2, x));
      const startY = Math.min(size.height - halfHeight - 2, Math.max(halfHeight + 2, y));

      activeIndex.value = index;
      grabDX.value = startX - values[index * 4];
      grabDY.value = startY - values[index * 4 + 1];
      touchX.value = startX;
      touchY.value = startY;
    },
    [activeIndex, grabDX, grabDY, placedFlags, readGeometry, shapes, size.height, size.width, sizes, touchX, touchY]
  );

  const probeTapAt = useCallback(
    (x: number, y: number) => {
      const index = pickPiece(readGeometry(), shapes, sizes, x, y);

      probeHit('jtap', index);

      if (index >= 0) {
        handleTapIndex(index);
      }
    },
    [handleTapIndex, readGeometry, shapes, sizes]
  );

  const probeHoldAt = useCallback(
    (x: number, y: number) => {
      const index = pickPiece(readGeometry(), shapes, sizes, x, y);

      if (index >= 0) {
        handleHoldIndex(index);
      }
    },
    [handleHoldIndex, readGeometry, shapes, sizes]
  );

  const pan = Gesture.Pan()
    .minDistance(8)
    .onBegin(() => {
      runOnJS(probeHit)('begin');
    })
    .onTouchesDown(() => {
      runOnJS(probeHit)('raw');
    })
    .onStart((event) => {
      const values = hits.value;
      const index = pickPiece(values, shapes, sizes, event.x, event.y);

      runOnJS(probeHit)('start');
      runOnJS(probeHit)('wPick', index);
      runOnJS(probeHit)('wN', values.length);
      runOnJS(probeHit)('wX', values[0] === undefined ? -1 : values[0]);
      runOnJS(probeHit)('wY', values[1] === undefined ? -1 : values[1]);
      runOnJS(probeHit)('wS', shapes.length);
      runOnJS(probeHit)('evX', Math.round(event.x));
      runOnJS(probeHit)('evY', Math.round(event.y));
      runOnJS(probeGrab)(event.x, event.y);
    })
    .onUpdate((event) => {
      const index = activeIndex.value;

      runOnJS(probeHit)('update');

      if (index < 0) {
        return;
      }

      const halfWidth = sizes[index][0] / 2;
      const halfHeight = sizes[index][1] / 2;

      touchX.value = Math.min(size.width - halfWidth - 2, Math.max(halfWidth + 2, event.x));
      touchY.value = Math.min(size.height - halfHeight - 2, Math.max(halfHeight + 2, event.y));
    })
    .onEnd(() => {
      const index = activeIndex.value;

      runOnJS(probeHit)('end');

      if (index < 0) {
        return;
      }

      const centerX = touchX.value - grabDX.value;
      const centerY = touchY.value - grabDY.value;

      activeIndex.value = -1;
      runOnJS(finishDrag)(index, centerX, centerY);
    })
    .onFinalize(() => {
      if (activeIndex.value >= 0) {
        activeIndex.value = -1;
      }
    });

  const longPress = Gesture.LongPress()
    .minDuration(FLIP_HOLD)
    .enabled(stage.flip)
    .onStart((event) => {
      runOnJS(probeHit)('hold');
      runOnJS(probeHoldAt)(event.x, event.y);
    });

  const tap = Gesture.Tap()
    .maxDuration(190)
    .onEnd((event, success) => {
      runOnJS(probeHit)('tapEnd');

      if (!success) return;

      runOnJS(probeTapAt)(event.x, event.y);
    })
    .onFinalize(() => {
      runOnJS(probeHit)('tapFin');
    });

  const gesture = stage.flip ? Gesture.Exclusive(pan, longPress, tap) : Gesture.Exclusive(pan, tap);

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.oceanDeep }}>
      <StageBackdrop />
      <WorkshopWater height={windowHeight} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 8 * scale, bottom: 24 * scale }}><GameCharacter game="repairman" width={Math.min(windowWidth * .19, 270 * scale)} height={340 * scale} /></View>

      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <WorkshopHeader title={`${stage.id}. ${puzzle.stageName}`} scale={scale} onExit={onExit} onReset={() => { reset(); onRestart(); }} />

      <View className="flex-1 items-center justify-center" style={{ flexDirection: 'row', gap: 16 * scale, paddingHorizontal: 16 * scale }}>
        <GestureDetector gesture={gesture}>
          <View
            testID="repairman-workbench"
            className="overflow-hidden rounded-3xl"
            style={{
              width: size.width,
              height: size.height,
              borderRadius: 48 * scale,
              backgroundColor: '#DDF8FAF5',
              boxShadow: `0 ${10 * scale}px 0 #0087DB, 0 0 0 ${8 * scale}px ${completed ? '#FFE093' : '#F3FFFF'}`
            }}
          >
            <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: 22, bottom: 22, width: 2, backgroundColor: '#91CDEB80' }} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 18, top: 15, width: 48 * scale, height: 16 * scale, borderRadius: 12, backgroundColor: '#FFFFFFC0', transform: [{ rotate: '-35deg' }] }} />
            <View testID="repairman-model" pointerEvents="none" style={{ position: 'absolute', left: 12, top: 12, width: size.width * .47, height: size.height * .6, alignItems: 'center', zIndex: 1 }}>
              <Text style={{ fontFamily: FONT, color: '#23748F', fontSize: Math.max(13, 20 * scale) }}>이렇게 만들어요</Text>
              <CompletedModel pieces={pieces} width={size.width * .44} height={size.height * .48} />
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 10, width: size.width * .48 - 10, bottom: 12, borderRadius: 20, backgroundColor: 'transparent' }}>
              <Text style={{ fontFamily: FONT, color: '#A77A50', textAlign: 'center', marginTop: size.height * .64, fontSize: 18 * scale }}>조각을 골라요</Text>
            </View>
            {/* assembly pad — the silhouette target sits on top of the workbench */}
            <View
              pointerEvents="none"
              style={[styles.zone, { left: size.width * 0.5 + 6, right: 10, top: 10, bottom: 12, backgroundColor: 'transparent', borderWidth: 0 }]}
            />

            {puzzle.slots
              ? pieces.map((piece) => (
                  <Ghost key={piece.id} piece={piece} fill={piece.color} opacity={0.16} />
                ))
              : null}

            {puzzle.slots
              ? pieces.map((piece) => <Slot key={piece.id} piece={piece} />)
              : (
                <Svg width={size.width} height={size.height} style={{ position: 'absolute' }}>
                  <Path
                    d={puzzle.silhouette}
                    fill="none"
                    stroke="#59A6B6"
                    strokeWidth={2}
                    strokeDasharray="7 6"
                  />
                </Svg>
              )}

            {!puzzle.slots
              ? pieces.map((piece) =>
                  piece.needsHint ? (
                    <Hint key={'hint' + piece.id} piece={piece} />
                  ) : null
                )
              : null}

            <View
              style={{
                position: 'absolute',
                left: puzzle.pedestal.x,
                top: puzzle.pedestal.y,
                width: puzzle.pedestal.width,
                height: puzzle.pedestal.height,
                backgroundColor: '#B5DFF080'
              }}
              className="rounded-md"
            />

            {pieces.map((piece, index) => (
              <GamePiece
                key={piece.id}
                piece={piece}
                index={index}
                placed={placed[piece.id] ?? false}
                turns={turns[piece.id] ?? 0}
                flipped={flipped[piece.id] ?? false}
                hits={hits}
                activeIndex={activeIndex}
                touchX={touchX}
                touchY={touchY}
                grabDX={grabDX}
                grabDY={grabDY}
              />
            ))}
          </View>
        </GestureDetector>
      </View>

      <View className="items-center" style={{ height: 108 * scale, paddingTop: 14 * scale }}>
        <Text style={{ color: '#163F83', fontFamily: FONT, fontSize: Math.max(12, 21 * scale), backgroundColor: '#FFF6DB', borderRadius: 28 * scale, paddingHorizontal: 32 * scale, paddingVertical: 8 * scale, overflow: 'hidden', boxShadow: '0 4px 0 #0088D8' }}>
          놓은 조각 {placedCount}/{pieces.length} · 시도 {snaps + misses}
        </Text>
        {completed ? (
          <Text className="mt-1" style={{ color: '#FFE18A', fontFamily: FONT, fontSize: Math.max(20, 30 * scale) }}>완성!</Text>
        ) : (
          <Text className="mt-1" style={{ color: '#FFFFFF', fontFamily: FONT, fontSize: Math.max(12, 19 * scale) }}>
            {stage.rotate && stage.flip
              ? '탭=돌리기 · 200ms 누르면 뒤집기'
              : stage.rotate
                ? '탭해서 돌려 보세요'
                : stage.flip
                  ? '200ms 누르면 뒤집혀요'
                  : '모양을 보고 맞춰 보세요'}
          </Text>
        )}
      </View>
      </SafeAreaView>

      <GestureDetector
        gesture={Gesture.Tap()
          .onEnd(() => runOnJS(probeHit)('ctl'))
          .onFinalize(() => runOnJS(probeHit)('ctlFin'))}
      >
        <View style={{ position: 'absolute', right: 8, bottom: 8, width: 56, height: 56, backgroundColor: '#FF3B30' }} />
      </GestureDetector>
      <GestureProbe />
    </View>
  );
}

function Hint({ piece }: { piece: Piece }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: piece.slot.x - PIECE_PAD,
        top: piece.slot.y - PIECE_PAD
      }}
    >
      <PieceGraphic
        piece={piece}
        edges={piece.edges}
        fill="none"
        stroke="#FB923C"
        strokeWidth={1.5}
      />
    </View>
  );
}

function Ghost({ piece, fill, opacity }: { piece: Piece; fill: string; opacity: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: piece.slot.x - PIECE_PAD,
        top: piece.slot.y - PIECE_PAD
      }}
    >
      <PieceGraphic piece={piece} edges={piece.edges} fill={fill} opacity={opacity} />
    </View>
  );
}

function Slot({ piece }: { piece: Piece }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: piece.slot.x - PIECE_PAD,
        top: piece.slot.y - PIECE_PAD
      }}
    >
      <PieceGraphic piece={piece} edges={piece.edges} fill="none" stroke="#59A6B6" strokeWidth={2} />
    </View>
  );
}

const styles = {
  zone: {
    position: 'absolute' as const,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.85)'
  },
};
