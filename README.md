# Orbit Gizmo

A framework-independent 3D orbit navigation widget. It uses a canvas for an interactive orientation cube, a compass and rotation arrows; the host owns the camera and rendering.

| Light theme | Dark theme |
| --- | --- |
| ![Orbit Gizmo in a light theme](docs/screenshots/light.png) | ![Orbit Gizmo in a dark theme](docs/screenshots/dark.png) |

These are captures of the [interactive example](examples/index.html). Run `npm run build` first, then serve the repository directory over HTTP and open `examples/` (append `?theme=dark` for the dark theme).

## Install

Depend on a distribution tag, which holds the built package (nothing is built at install):

```json
"@semanticatlas/orbit-gizmo": "github:SemanticAtlas/orbit-gizmo#orbit-gizmo-dist-v0.1.0"
```

Maintainers create the tag with `just dist` (it commits the build on the `dist` branch), then push the branch and the tag.

## Navigation variants

Choose `variant: 'cube'` (default), `'axes'` or `'sphere'`. The axes and sphere have clickable axis markers, and all variants support dragging, compass, rotation arrows, keyboard and home.

| Axes | Sphere |
| --- | --- |
| ![Axes orientation widget](docs/screenshots/axes.png) | ![Sphere orientation widget](docs/screenshots/sphere.png) |

Try `examples/?variant=axes` or `examples/?variant=sphere`.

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
