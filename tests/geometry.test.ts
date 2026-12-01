import { describe, expect, it } from 'vitest';
import { compassPoints, cubeGeometry, hitCompass, hitCube, hitRotation, orientTo } from '../src/geometry.js';

describe('orbit geometry', () => {
  it('distinguishes the visible face, edge and corner', () => {
    const cube = cubeGeometry({ yaw: 0, pitch: 0 });
    expect(hitCube(cube, [80, 80])).toMatchObject({ kind: 'face', direction: [0, 0, 1] });
    expect(hitCube(cube, [80, 46])).toMatchObject({ kind: 'edge', direction: [0, 1, 1] });
    expect(hitCube(cube, [114, 46])).toMatchObject({ kind: 'corner', direction: [1, 1, 1] });
    expect(hitCube(cube, [5, 5])).toBeNull();
    expect(hitCube(cubeGeometry({ yaw: Math.PI, pitch: 0 }), [80, 80])).toMatchObject({ kind: 'face', direction: [0, 0, -1] });
  });

  it('projects one, two or three visible faces as the camera moves', () => {
    expect(cubeGeometry({ yaw: 0, pitch: 0 }).faces.map((face) => face.id)).toEqual(['front']);
    expect(cubeGeometry({ yaw: Math.PI / 4, pitch: 0 }).faces.map((face) => face.id)).toEqual(['front', 'right']);
    expect(cubeGeometry({ yaw: Math.PI / 4, pitch: Math.PI / 6 }).faces.map((face) => face.id)).toEqual(['front', 'right', 'top']);
    expect(cubeGeometry({ yaw: -Math.PI / 4, pitch: -Math.PI / 6 }).faces.map((face) => face.id)).toEqual(['front', 'left', 'bottom']);
  });

  it('chooses the shortest turn, edge and corner angles, and clamps vertical views', () => {
    const current = { yaw: 2 * Math.PI - 0.1, pitch: 0.3 };
    expect(orientTo(current, [0, 0, 1]).yaw).toBeCloseTo(2 * Math.PI);
    expect(orientTo(current, [0, 1, 1]).pitch).toBeCloseTo(Math.PI / 4);
    const corner = orientTo(current, [1, 1, 1]);
    expect(corner.yaw).toBeCloseTo(2 * Math.PI + Math.PI / 4);
    expect(corner.pitch).toBeCloseTo(Math.atan(1 / Math.sqrt(2)));
    expect(orientTo(current, [0, 1, 0]).pitch).toBeCloseTo(89 * Math.PI / 180);
    expect(orientTo(current, [0, 0, 0])).toEqual(current);
  });

  it('rotates the compass with the camera and resolves arrows', () => {
    const north = compassPoints(0)[0]!;
    const east = compassPoints(Math.PI / 2)[1]!;
    expect(east.point[0]).toBeCloseTo(north.point[0]);
    expect(east.point[1]).toBeCloseTo(north.point[1]);
    expect(hitCompass(0, north.point)).toMatchObject({ name: 'N', direction: [0, 0, 1] });
    expect(hitRotation([20, 80])).toBe(-1);
    expect(hitRotation([180, 80])).toBe(1);
    expect(hitRotation([100, 80])).toBeNull();
  });
});
