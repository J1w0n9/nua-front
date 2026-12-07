import {
  circlePath,
  circlePolygon,
  rectPath,
  rectPolygon,
  semicirclePath,
  semicirclePolygon
} from './geometry';
import { Piece, PieceEdges, Point } from './types';

const WAVE_STEPS = 36;
const ROUND = (value: number) => Math.round(value * 100) / 100;

/** A single sine period drawn as a ribbon that fills the whole width of the box. */
function waveOutline(width: number, height: number) {
  const half = width * 0.19;
  const amplitude = width * 0.31;
  const centerX = width / 2;
  const points: Point[] = [];
  const edge = (step: number, offset: number) => {
    const y = (height * step) / WAVE_STEPS;
    const rise = y / height;
    // The tip (local y = 0) thins out so the blade does not end in a chopped edge.
    const taper = rise < 0.12 ? 0.32 + (rise / 0.12) * 0.68 : 1;

    return { x: centerX + amplitude * Math.sin((2 * Math.PI * y) / height) + offset * taper, y };
  };

  for (let step = 0; step <= WAVE_STEPS; step += 1) {
    points.push(edge(step, half));
  }

  for (let step = WAVE_STEPS; step >= 0; step -= 1) {
    points.push(edge(step, -half));
  }

  return points;
}

export function piecePath(piece: Piece, edges: PieceEdges) {
  if (piece.shape === 'wave') {
    return waveOutline(piece.width, piece.height)
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${ROUND(point.x)},${ROUND(point.y)}`)
      .join(' ') + ' Z';
  }

  if (piece.shape === 'dome') {
    return `M0,${piece.height} A${piece.width / 2},${piece.height} 0 0 1 ${piece.width},${piece.height} Z`;
  }

  if (piece.shape === 'circle') {
    return circlePath(piece.width, piece.height);
  }

  if (piece.shape === 'semicircle') {
    return semicirclePath(piece.width, edges);
  }

  return rectPath(piece.width, piece.height, edges, piece.chamfers);
}

const DOME_STEPS = 24;

/** Same elliptical arc as the dome path, so silhouette, hit test and body match the drawing. */
function domePolygon(width: number, height: number) {
  const radiusX = width / 2;
  const radiusY = height;
  const points: Point[] = [];

  for (let step = 0; step <= DOME_STEPS; step += 1) {
    const angle = Math.PI + (Math.PI * step) / DOME_STEPS;

    points.push({ x: radiusX + radiusX * Math.cos(angle), y: radiusY + radiusY * Math.sin(angle) });
  }

  return points;
}

export function piecePolygon(piece: Piece) {
  if (piece.shape === 'wave') {
    return waveOutline(piece.width, piece.height);
  }

  if (piece.shape === 'dome') {
    return domePolygon(piece.width, piece.height);
  }

  if (piece.shape === 'circle') {
    return circlePolygon(piece.width, piece.height);
  }

  if (piece.shape === 'semicircle') {
    return semicirclePolygon(piece.width, piece.edges);
  }

  return rectPolygon(piece.width, piece.height, piece.edges, piece.chamfers);
}

export function shiftedPolygon(piece: Piece): Point[] {
  return piecePolygon(piece).map((point) => ({
    x: point.x + piece.slot.x,
    y: point.y + piece.slot.y
  }));
}
