import React, { useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MAX_ZOOM, MIN_ZOOM, useViewportCamera } from '../src/index.js';
import './styles.css';

const plane = { width: 760, height: 520 };
const initialCamera = { x: 0, y: 0, zoom: 1 };
const points = [
  { name: 'Triangle', x: 220, y: 175, color: 'plum' },
  { name: 'Circle', x: 500, y: 225, color: 'skyblue' },
  { name: 'Square', x: 348, y: 365, color: 'lightgreen' },
];

function Demo() {
  const [camera, setCamera] = useState(initialCamera);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [selected, setSelected] = useState(null);
  const { ref, handlers, isInteracting, zoomTo, focusOn, reset } = useViewportCamera({
    camera,
    onCameraChange: setCamera,
    plane,
    viewport,
  });

  React.useEffect(() => {
    const element = document.getElementById('camera-viewport');
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setViewport({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const choosePoint = useCallback((point) => {
    setSelected(point.name);
    focusOn({ x: point.x / plane.width, y: point.y / plane.height });
  }, [focusOn]);

  return (
    <>
      <h1>React Viewport Camera</h1>
      <p>Drag to pan, scroll or pinch to zoom, and select a shape to focus it.</p>
      <div id="camera-viewport" ref={ref} {...handlers} className={isInteracting ? 'dragging' : ''}>
        <div
          className="plane"
          style={{
            ...plane,
            transform: `translate(-50%, -50%) translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
          }}
        >
          <svg width={plane.width} height={plane.height} aria-hidden="true">
            <defs>
              <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 H 0 V 32" fill="none" stroke="#31414c" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            <path d="M 220 175 L 500 225 L 348 365 Z" fill="none" stroke="#6d8c9e" strokeDasharray="5 7" />
          </svg>
          {points.map((point) => (
            <button
              key={point.name}
              type="button"
              className={`point ${point.name.toLowerCase()}`}
              style={{ left: point.x, top: point.y, '--point-color': point.color }}
              aria-pressed={selected === point.name}
              onClick={() => choosePoint(point)}
            >
              {point.name}
            </button>
          ))}
        </div>
        <div className="controls" data-camera-control>
          <button
            type="button"
            aria-label="Zoom out"
            disabled={camera.zoom <= MIN_ZOOM}
            onClick={() => zoomTo(camera.zoom / 1.25)}
          >−</button>
          <span aria-label="Zoom level">{Math.round(camera.zoom * 100)}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={camera.zoom >= MAX_ZOOM}
            onClick={() => zoomTo(camera.zoom * 1.25)}
          >+</button>
          <button type="button" onClick={() => { setSelected(null); reset(); }}>Reset</button>
        </div>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')).render(<Demo />);
