import { type Orientation } from './geometry.js';
export type { Orientation } from './geometry.js';
export interface GizmoLabels {
    navigation: string;
    help: string;
    home: string;
    rotateLeft: string;
    rotateRight: string;
    front: string;
    back: string;
    left: string;
    right: string;
    top: string;
    bottom: string;
}
export interface OrbitGizmoOptions {
    getOrientation(): Orientation;
    setOrientation(orientation: Orientation, options: {
        animate: boolean;
    }): void;
    home(): void;
    labels?: Partial<GizmoLabels>;
    variant?: 'cube' | 'axes' | 'sphere';
}
/** Canvas-based orbit control independent of the host renderer and framework. */
export declare class OrbitGizmo {
    private readonly options;
    private readonly root;
    private readonly canvas;
    private readonly win;
    private readonly labels;
    private readonly cleanups;
    private frame;
    private end;
    private pointer;
    private drag;
    private suppressClick;
    private disposed;
    constructor(container: HTMLElement, options: OrbitGizmoOptions);
    /** Call after the host changes or animates its camera or theme. */
    refresh(): void;
    dispose(): void;
    private listen;
    private orientation;
    private refreshFor;
    private eventPoint;
    private hit;
    private canDrag;
    private goHome;
    private keydown;
    private hitLabel;
    private draw;
}
