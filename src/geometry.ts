export interface Orientation { yaw: number; pitch: number }
export type Point = [number, number];
export type Vector = [number, number, number];
export type Hit = { kind: 'face' | 'edge' | 'corner'; id: string; direction: Vector };
interface Face extends Hit { points: Point[] }
interface Edge extends Hit { points: [Point, Point] }
interface Corner extends Hit { point: Point }
export interface CubeGeometry { faces: Face[]; edges: Edge[]; corners: Corner[] }
export type Cardinal = 'N' | 'E' | 'S' | 'W';
export interface CompassPoint { name: Cardinal; point: Point; direction: Vector }
export const MAX_PITCH = 89 * Math.PI / 180;

export interface AxisMarker extends Hit { point: Point; depth: number }

export function axisMarkers(camera: Orientation): AxisMarker[] {
  const { yaw, pitch } = camera;
  const s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const right: Vector = [c, 0, -s], up: Vector = [-s * sp, cp, -c * sp], forward: Vector = [-s * cp, -sp, -c * cp];
  const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const axes: [string, Vector][] = [
    ['right', [1, 0, 0]], ['left', [-1, 0, 0]], ['top', [0, 1, 0]],
    ['bottom', [0, -1, 0]], ['front', [0, 0, 1]], ['back', [0, 0, -1]],
  ];
  return axes.map(([id, direction]): AxisMarker => ({
    kind: 'face', id, direction,
    point: [100 + 55 * dot(direction, right), 88 - 55 * dot(direction, up)],
    depth: dot(direction, forward),
  })).sort((a, b) => b.depth - a.depth);
}

export function hitAxis(markers: AxisMarker[], point: Point): AxisMarker | null {
  const hits = markers.map((item) => ({ item, distance: Math.hypot(point[0] - item.point[0], point[1] - item.point[1]) }))
    .filter(({ distance }) => distance <= 12)
    .sort((a, b) => a.item.depth - b.item.depth || a.distance - b.distance);
  return hits[0]?.item ?? null;
}

export function compassPoints(yaw: number): CompassPoint[] {
  const directions: [Cardinal, Vector][] = [
    ['N', [0, 0, 1]], ['E', [1, 0, 0]], ['S', [0, 0, -1]], ['W', [-1, 0, 0]],
  ];
  return directions.map(([name, direction], i) => {
    const angle = i * Math.PI / 2 - yaw;
    return { name, direction, point: [100 + 72 * Math.sin(angle), 180 + 16 * Math.cos(angle)] };
  });
}

export function hitCompass(yaw: number, point: Point): CompassPoint | null {
  const points = compassPoints(yaw).map((item) => ({ item, distance: Math.hypot(point[0] - item.point[0], point[1] - item.point[1]) }));
  points.sort((a, b) => a.distance - b.distance);
  return points[0] && points[0].distance <= 12 ? points[0].item : null;
}

export function hitRotation(point: Point): -1 | 1 | null {
  if (point[1] < 35 || point[1] > 125) return null;
  if (point[0] >= 0 && point[0] <= 35) return -1;
  if (point[0] >= 165 && point[0] <= 200) return 1;
  return null;
}

const VERTICES: Vector[] = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
];
const FACES: { id: string; direction: Vector; vertices: number[] }[] = [
  { id: 'front', direction: [0, 0, 1], vertices: [4, 5, 6, 7] },
  { id: 'back', direction: [0, 0, -1], vertices: [0, 3, 2, 1] },
  { id: 'left', direction: [-1, 0, 0], vertices: [0, 4, 7, 3] },
  { id: 'right', direction: [1, 0, 0], vertices: [1, 2, 6, 5] },
  { id: 'top', direction: [0, 1, 0], vertices: [3, 7, 6, 2] },
  { id: 'bottom', direction: [0, -1, 0], vertices: [0, 1, 5, 4] },
];

export function cubeGeometry(camera: Orientation): CubeGeometry {
  const { yaw, pitch } = camera;
  const s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const right: Vector = [c, 0, -s], up: Vector = [-s * sp, cp, -c * sp], forward: Vector = [-s * cp, -sp, -c * cp];
  const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const point = (p: Vector): Point => [80 + 34 * dot(p, right), 80 - 34 * dot(p, up)];
  const points = VERTICES.map(point);
  const faces: Face[] = [];
  const edges = new Map<string, Edge>();
  const corners = new Map<number, Corner>();
  for (const face of FACES) {
    if (dot(face.direction, forward) >= -1e-8) continue;
    faces.push({ kind: 'face', id: face.id, direction: face.direction, points: face.vertices.map((i) => points[i]!) });
    for (let i = 0; i < face.vertices.length; i++) {
      const a = face.vertices[i]!, b = face.vertices[(i + 1) % face.vertices.length]!;
      const id = [Math.min(a, b), Math.max(a, b)].join('-');
      const va = VERTICES[a]!, vb = VERTICES[b]!;
      edges.set(id, { kind: 'edge', id, points: [points[a]!, points[b]!], direction: [va[0] === vb[0] ? va[0] : 0, va[1] === vb[1] ? va[1] : 0, va[2] === vb[2] ? va[2] : 0] });
      corners.set(a, { kind: 'corner', id: String(a), point: points[a]!, direction: va });
    }
  }
  return { faces, edges: [...edges.values()], corners: [...corners.values()] };
}

function segmentDistance(point: Point, [a, b]: [Point, Point]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / length)) : 0;
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dy);
}

function inside(point: Point, polygon: Point[]): boolean {
  let positive = false, negative = false;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!, b = polygon[(i + 1) % polygon.length]!;
    const cross = (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]);
    if (cross > 1e-8) positive = true;
    if (cross < -1e-8) negative = true;
  }
  return !(positive && negative);
}

export function hitCube(geometry: CubeGeometry, point: Point): Hit | null {
  const corners = geometry.corners.map((item) => ({ item, distance: Math.hypot(point[0] - item.point[0], point[1] - item.point[1]) }));
  corners.sort((a, b) => a.distance - b.distance);
  if (corners[0] && corners[0].distance <= 12) return corners[0].item;
  const edges = geometry.edges.map((item) => ({ item, distance: segmentDistance(point, item.points) }));
  edges.sort((a, b) => a.distance - b.distance);
  if (edges[0] && edges[0].distance <= 9) return edges[0].item;
  return geometry.faces.find((face) => inside(point, face.points)) ?? null;
}

export function orientTo(current: Orientation, direction: Vector): Orientation {
  const [x, y, z] = direction;
  if (x === 0 && y === 0 && z === 0) return { ...current };
  const yaw = x === 0 && z === 0 ? current.yaw : Math.atan2(x, z);
  const delta = Math.atan2(Math.sin(yaw - current.yaw), Math.cos(yaw - current.yaw));
  const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(y, Math.hypot(x, z))));
  return { yaw: current.yaw + delta, pitch };
}
