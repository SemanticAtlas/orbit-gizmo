export interface Orientation {
    yaw: number;
    pitch: number;
}
export type Point = [number, number];
export type Vector = [number, number, number];
export type Hit = {
    kind: 'face' | 'edge' | 'corner';
    id: string;
    direction: Vector;
};
interface Face extends Hit {
    points: Point[];
}
interface Edge extends Hit {
    points: [Point, Point];
}
interface Corner extends Hit {
    point: Point;
}
export interface CubeGeometry {
    faces: Face[];
    edges: Edge[];
    corners: Corner[];
}
export type Cardinal = 'N' | 'E' | 'S' | 'W';
export interface CompassPoint {
    name: Cardinal;
    point: Point;
    direction: Vector;
}
export declare const MAX_PITCH: number;
export interface AxisMarker extends Hit {
    point: Point;
    depth: number;
}
export declare function axisMarkers(camera: Orientation): AxisMarker[];
export declare function hitAxis(markers: AxisMarker[], point: Point): AxisMarker | null;
export declare function compassPoints(yaw: number): CompassPoint[];
export declare function hitCompass(yaw: number, point: Point): CompassPoint | null;
export declare function hitRotation(point: Point): -1 | 1 | null;
export declare function cubeGeometry(camera: Orientation): CubeGeometry;
export declare function hitCube(geometry: CubeGeometry, point: Point): Hit | null;
export declare function orientTo(current: Orientation, direction: Vector): Orientation;
export {};
