# API and integration

`new OrbitGizmo(container, options)` appends a widget to a DOM element. Import `@semanticatlas/orbit-gizmo/style.css` or include it with your application's styles. The package has no runtime dependencies and does not create, fit or render a 3D scene.

## Camera

The host provides:

- `getOrientation(): { yaw, pitch }`, with finite angles in radians.
- `setOrientation({ yaw, pitch }, { animate })`, which updates the host camera. `animate: false` is used during a drag; `animate: true` requests a transition for a click or keyboard step. The host chooses how to animate and should respect reduced-motion preferences.
- `home()`, which restores the host's default camera and fits the scene if desired.

The convention is a right-handed scene, **Y up**, zero yaw looking from **+Z** toward the target, positive yaw moving the camera toward **+X**, and positive pitch above the target. Pitch is limited to ±89° by the widget. Host adapters for other conventions must convert both incoming and outgoing angles. The compass uses N = +Z, E = +X, S = −Z and W = −X; those labels describe axes, not geographic directions.

The widget only changes orientation. The host retains its own target, distance, projection, selection and other state. Call `gizmo.refresh()` when camera orientation or theme changes outside the widget, including each frame of host-controlled animation if exact synchronization is needed. There is no permanent animation loop. `gizmo.dispose()` removes the widget, listeners and scheduled frames; it is safe to call more than once.

## Interaction

Click a visible face, edge or corner to look along its normal or bisector. Drag the cube to orbit; click the curved arrows to turn by 45° or a compass letter to select a horizontal axis. Focus the cube and use the arrow keys to turn, or Home to call `home()`. The home button is also keyboard accessible.

Set `variant` to `cube` (default), `axes` or `sphere`. On axes and sphere, click an axis marker (+X/−X, +Y/−Y, +Z/−Z) to look along that direction, or drag inside the widget to orbit. If markers overlap, the frontmost one is selected. Compass, arrows, keyboard and home work in every variant.

Set `options.labels` to override the accessible instructions, home and rotation labels, and the six face names. The compass letters are N/E/S/W. The widget requires a 2D canvas; the host is responsible for a fallback if one is unavailable.

## Appearance

The stylesheet uses `--orbit-gizmo-foreground`, `--orbit-gizmo-hover` and `--orbit-gizmo-accent`. Faces use subtle translucent pastel colours by default, so the background and foreground should provide sufficient contrast in either theme. Set `--orbit-gizmo-face-x`, `--orbit-gizmo-face-y` and `--orbit-gizmo-face-z` to customize the opposing face pairs; `--orbit-gizmo-face` overrides all three when an axis-specific colour is not set. Set these on the container or an ancestor and call `refresh()` after a theme change. The default width is 160 pixels; override `.orbit-gizmo` for another size. The canvas adapts to device pixel ratio.
