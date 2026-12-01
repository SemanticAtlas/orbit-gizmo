# Orbit Gizmo

A framework-independent 3D orbit navigation widget. It uses a canvas for an interactive orientation cube, a compass and rotation arrows; the host owns the camera and rendering.

| Light theme | Dark theme |
| --- | --- |
| ![Orbit Gizmo in a light theme](docs/screenshots/light.png) | ![Orbit Gizmo in a dark theme](docs/screenshots/dark.png) |

These are captures of the [interactive example](examples/index.html). Run `npm run build` first, then serve the repository directory over HTTP and open `examples/` (append `?theme=dark` for the dark theme).

## Other widgets

Alternative navigation widgets have been discussed, but are not implemented yet. The screenshots above show the same cube widget in two themes, not different widgets.

```ts
import { OrbitGizmo } from '@semanticatlas/orbit-gizmo';
import '@semanticatlas/orbit-gizmo/style.css';

const gizmo = new OrbitGizmo(container, {
  getOrientation: () => ({ yaw: camera.yaw, pitch: camera.pitch }),
  setOrientation: ({ yaw, pitch }, { animate }) => camera.turnTo(yaw, pitch, animate),
  home: () => camera.fitAndReset(),
});

// Also call gizmo.refresh() when the camera or theme changes externally.
// Call gizmo.dispose() when the view is closed.
```

The callback methods in this example are supplied by the host. See [the API and integration guide](docs/API.md) for the camera conventions, CSS, accessibility and lifecycle.

The project is under development. The public Git repository can be used at a pinned revision; it is not published to npm.
