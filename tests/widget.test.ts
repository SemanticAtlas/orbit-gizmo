// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrbitGizmo, type Orientation } from '../src/index.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('OrbitGizmo', () => {
  function make(variant?: 'cube' | 'axes' | 'sphere') {
    vi.useFakeTimers();
    const fills: string[] = [];
    const context = new Proxy({} as CanvasRenderingContext2D, {
      get: () => vi.fn(),
      set: (_target, key, value: unknown) => {
        if (key === 'fillStyle' && typeof value === 'string') fills.push(value);
        return true;
      },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    const host = document.createElement('div');
    document.body.append(host);
    let orientation: Orientation = { yaw: 0, pitch: 0 };
    const setOrientation = vi.fn((value: Orientation, _options: { animate: boolean }) => { orientation = value; });
    const home = vi.fn();
    const widget = new OrbitGizmo(host, { getOrientation: () => orientation, setOrientation, home, ...(variant ? { variant } : {}) });
    const canvas = host.querySelector('canvas')!;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 220 } as DOMRect);
    canvas.setPointerCapture = vi.fn();
    return { widget, canvas, host, fills, setOrientation, home, set: (value: Orientation) => { orientation = value; } };
  }

  it('distinguishes visible faces with configurable muted colours', () => {
    const { widget, host, fills, set } = make();
    set({ yaw: 0.7, pitch: 0.5 });
    vi.advanceTimersByTime(20);
    expect(new Set(fills.filter((value) => value.startsWith('rgba('))).size).toBe(3);
    const root = host.querySelector<HTMLElement>('.orbit-gizmo')!;
    root.style.setProperty('--orbit-gizmo-face', '#b0b0b0');
    root.style.setProperty('--orbit-gizmo-face-x', '#abcabc');
    fills.length = 0;
    widget.refresh();
    vi.advanceTimersByTime(20);
    expect(fills).toContain('#abcabc');
    expect(fills.filter((value) => value === '#b0b0b0')).toHaveLength(2);
    widget.dispose();
  });

  it('responds to a face, an edge, a corner, compass and rotation controls', () => {
    const { widget, canvas, setOrientation, set } = make();
    const click = (x: number, y: number) => { canvas.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y })); };
    click(100, 54);
    expect(setOrientation).toHaveBeenLastCalledWith({ yaw: 0, pitch: Math.PI / 4 }, { animate: true });
    set({ yaw: 0, pitch: 0 });
    click(134, 54);
    expect(setOrientation.mock.lastCall![0].yaw).toBeCloseTo(Math.PI / 4);
    expect(setOrientation.mock.lastCall![0].pitch).toBeCloseTo(Math.atan(1 / Math.sqrt(2)));
    set({ yaw: 0, pitch: 0 });
    click(172, 180);
    expect(setOrientation.mock.lastCall![0].yaw).toBeCloseTo(Math.PI / 2);
    set({ yaw: 0, pitch: 0 });
    click(180, 80);
    expect(setOrientation.mock.lastCall![0].yaw).toBeCloseTo(Math.PI / 4);
    widget.dispose();
  });

  it('orbits while dragging, suppresses the subsequent click, and supports keyboard and home', () => {
    const { widget, canvas, host, setOrientation, home, set } = make();
    const pointer = (type: string, x: number, y: number) => {
      canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: y }));
    };
    pointer('pointerdown', 100, 88);
    pointer('pointermove', 120, 98);
    expect(setOrientation.mock.lastCall![0]).toEqual({ yaw: -0.16, pitch: 0.08 });
    expect(setOrientation.mock.lastCall![1]).toEqual({ animate: false });
    pointer('pointerup', 120, 98);
    const count = setOrientation.mock.calls.length;
    canvas.dispatchEvent(new MouseEvent('click', { clientX: 120, clientY: 98 }));
    expect(setOrientation).toHaveBeenCalledTimes(count);
    set({ yaw: 0, pitch: 0 });
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    expect(setOrientation.mock.lastCall![0].yaw).toBeCloseTo(Math.PI / 4);
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', cancelable: true }));
    host.querySelector('button')!.click();
    expect(home).toHaveBeenCalledTimes(2);
    widget.dispose();
    expect(host.querySelector('canvas')).toBeNull();
    const afterDispose = setOrientation.mock.calls.length;
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }));
    expect(setOrientation).toHaveBeenCalledTimes(afterDispose);
    vi.advanceTimersByTime(1000);
    expect(host.childElementCount).toBe(0);
  });

  it('rejects invalid orientation from the host', () => {
    const host = document.createElement('div');
    expect(() => new OrbitGizmo(host, { getOrientation: () => ({ yaw: NaN, pitch: 0 }), setOrientation: vi.fn(), home: vi.fn() })).toThrow(RangeError);
    expect(host.childElementCount).toBe(0);
  });

  for (const variant of ['axes', 'sphere'] as const) {
    it(`${variant} selects axes, supports dragging and keyboard, and disposes`, () => {
      const { widget, canvas, host, setOrientation, home, set } = make(variant);
      canvas.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 33 }));
      expect(setOrientation.mock.lastCall![0].pitch).toBeCloseTo(89 * Math.PI / 180);
      set({ yaw: 0, pitch: 0 });
      canvas.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 88 }));
      expect(setOrientation.mock.lastCall![0]).toEqual({ yaw: 0, pitch: 0 });
      canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 88 }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 110, clientY: 98 }));
      expect(setOrientation.mock.lastCall![0]).toEqual({ yaw: -0.08, pitch: 0.08 });
      canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 110, clientY: 98 }));
      canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', cancelable: true }));
      expect(home).toHaveBeenCalledOnce();
      widget.dispose();
      expect(host.childElementCount).toBe(0);
    });
  }
});
