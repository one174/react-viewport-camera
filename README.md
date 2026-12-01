# React Viewport Camera

A controlled React hook for moving and zooming a two-dimensional surface. Use it with a diagram, image, or virtual canvas. The package takes care of gestures and camera bounds while your application renders the surface.

Drag to pan, pinch to zoom on touch screens, or double-click to zoom toward the pointer. A mouse wheel zooms and smooth two-axis scrolling pans. You can also move the camera from your own controls.

## Try the example

From the package directory, use Node.js 22 or later.

```sh
npm install --no-save --package-lock=false react react-dom vite
npm exec vite -- --open /example/
```

The example renders an SVG diagram and uses local styles. It loads no remote assets or services at runtime.

## Use the hook

React 18 or 19 is a peer dependency. This example assumes a 640 × 400 viewport and an 800 × 600 plane. For a responsive viewport, get its dimensions from a `ResizeObserver` and pass the latest measured size to the hook.

```jsx
import { useState } from 'react';
import { useViewportCamera } from 'react-viewport-camera';

const viewport = { width: 640, height: 400 };
const plane = { width: 800, height: 600 };

export function Diagram({ children }) {
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const { ref, handlers, zoomTo, reset } = useViewportCamera({
    camera,
    onCameraChange: setCamera,
    viewport,
    plane,
  });

  return (
    <div
      ref={ref}
      {...handlers}
      style={{ ...viewport, position: 'relative', overflow: 'hidden', touchAction: 'none' }}
    >
      <div
        style={{
          ...plane,
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
        }}
      >
        {children}
      </div>
      <div data-camera-control style={{ position: 'absolute', top: 12, right: 12 }}>
        <button type="button" onClick={() => zoomTo(camera.zoom / 1.25)}>Zoom out</button>
        <button type="button" onClick={() => zoomTo(camera.zoom * 1.25)}>Zoom in</button>
        <button type="button" onClick={reset}>Reset</button>
      </div>
    </div>
  );
}
```

## API

| Input | Meaning |
| --- | --- |
| `camera` | Controlled `{ x, y, zoom }` state. Offsets are in CSS pixels from the viewport center. Zoom ranges from 1 to 3.5. |
| `onCameraChange` | Receives the next bounded camera. Pass a state setter or a callback that updates your controlled state. |
| `plane` | Width and height of the unscaled surface, in CSS pixels. |
| `viewport` | Current width and height of the visible area, in CSS pixels. |
| `captureTrackpadPinch` | Use `true` to handle Ctrl-modified wheel events as pinch zoom inside the viewport. By default these events are left to the browser. |

Attach `ref` and `handlers` to the same viewport element. Set `touch-action: none` on that element when you want the hook to own its touch gestures. Position your controls outside the viewport or wrap them in an element with `data-camera-control` to exclude them from gestures. Keep keyboard-accessible buttons available for zoom and reset.

The hook returns `isInteracting`, `zoomTo(zoom, anchor?)`, `focusOn(point, minimumZoom?)`, and `reset()`. A zoom anchor is a pixel point measured from the viewport center. A focus point uses normalized `x` and `y` values between 0 and 1 on the unscaled plane. Reset centers the plane at its minimum zoom.

Framework-independent `zoomAt(camera, zoom, anchor?)` and `boundCamera(camera, plane, viewport)` functions are available from `react-viewport-camera/camera-math`. Pass a positive, finite camera zoom and finite dimensions. Resizing and panning preserve a bounded overscroll margin.

## Tests

```sh
npm test
```

The tests use Node's built-in test runner and can run without installing React.

## License

Copyright and release licensing are pending.
