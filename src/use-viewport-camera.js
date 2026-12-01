import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { boundCamera, clamp, zoomAt } from './camera-math.js';

const DRAG_THRESHOLD = 6;
const CLICK_SUPPRESSION_MS = 300;
const WHEEL_IDLE_MS = 140;

function isControl(target) {
  return Boolean(target?.closest?.('[data-camera-control]'));
}

function localPoint(node, clientX, clientY) {
  const rect = node.getBoundingClientRect();
  return {
    x: clientX - rect.left - rect.width / 2,
    y: clientY - rect.top - rect.height / 2,
  };
}

function between(first, second) {
  return {
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
    center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
  };
}

export function useViewportCamera({
  camera, onCameraChange, plane, viewport, captureTrackpadPinch = false,
}) {
  const [element, setElement] = useState(null);
  const [isInteracting, setIsInteracting] = useState(false);
  const current = useRef(camera);
  const geometry = useRef({ plane, viewport });
  const notify = useRef(onCameraChange);
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const wheelTimer = useRef(null);
  const suppressClickUntil = useRef(0);

  const commit = useCallback((next, previous = current.current) => {
    const { plane, viewport } = geometry.current;
    const bounded = boundCamera(next, plane, viewport);
    current.current = bounded;

    if (bounded.x !== previous.x || bounded.y !== previous.y || bounded.zoom !== previous.zoom) {
      notify.current(bounded);
    }
  }, []);

  useLayoutEffect(() => {
    notify.current = onCameraChange;
  }, [onCameraChange]);

  useLayoutEffect(() => {
    geometry.current = {
      plane: { width: plane.width, height: plane.height },
      viewport: { width: viewport.width, height: viewport.height },
    };
    const next = { x: camera.x, y: camera.y, zoom: camera.zoom };
    commit(next, next);
  }, [camera.x, camera.y, camera.zoom, commit, plane.width, plane.height, viewport.width, viewport.height]);

  const zoomTo = useCallback((zoom, anchor) => {
    commit(zoomAt(current.current, zoom, anchor));
  }, [commit]);

  const focusOn = useCallback((point, minimumZoom = 1.7) => {
    const { width, height } = geometry.current.plane;
    const { zoom } = zoomAt(current.current, Math.max(minimumZoom, current.current.zoom));
    commit({
      x: (0.5 - point.x) * width * zoom,
      y: (0.5 - point.y) * height * zoom,
      zoom,
    });
  }, [commit]);

  const reset = useCallback(() => {
    commit({ x: 0, y: 0, zoom: 1 });
  }, [commit]);

  function restartGesture() {
    const [first, second] = pointers.current.values();
    if (second) {
      gesture.current = { type: 'pinch', camera: current.current, ...between(first, second) };
    } else if (first) {
      gesture.current = { type: 'drag', camera: current.current, start: first, moved: false };
    } else {
      gesture.current = null;
    }
  }

  function markMovement() {
    clearTimeout(wheelTimer.current);
    setIsInteracting(true);
    suppressClickUntil.current = performance.now() + CLICK_SUPPRESSION_MS;
  }

  function onPointerDown(event) {
    if (isControl(event.target) || event.button !== 0 || pointers.current.size >= 2) return;
    if (pointers.current.size === 0) suppressClickUntil.current = 0;

    const node = event.currentTarget;
    pointers.current.set(event.pointerId, localPoint(node, event.clientX, event.clientY));
    restartGesture();

    if (gesture.current.type === 'pinch') {
      event.preventDefault();
      for (const id of pointers.current.keys()) node.setPointerCapture(id);
      markMovement();
    }
  }

  function onPointerMove(event) {
    if (!pointers.current.has(event.pointerId)) return;

    const node = event.currentTarget;
    const point = localPoint(node, event.clientX, event.clientY);
    pointers.current.set(event.pointerId, point);
    const start = gesture.current;

    if (start.type === 'pinch') {
      const [first, second] = pointers.current.values();
      const { distance, center } = between(first, second);
      const zoom = start.camera.zoom * distance / start.distance;
      const anchored = zoomAt(start.camera, zoom, start.center);
      commit({
        x: anchored.x + center.x - start.center.x,
        y: anchored.y + center.y - start.center.y,
        zoom: anchored.zoom,
      });
    } else {
      const dx = point.x - start.start.x;
      const dy = point.y - start.start.y;
      if (!start.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      start.moved = true;
      commit({ x: start.camera.x + dx, y: start.camera.y + dy, zoom: start.camera.zoom });
    }

    event.preventDefault();
    markMovement();
    if (!node.hasPointerCapture(event.pointerId)) node.setPointerCapture(event.pointerId);
  }

  function finishPointer(event) {
    if (!pointers.current.has(event.pointerId)) return;

    const previous = gesture.current;
    pointers.current.delete(event.pointerId);
    restartGesture();

    const node = event.currentTarget;
    if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
    if (previous.type === 'pinch' || previous.moved || suppressClickUntil.current !== 0) {
      suppressClickUntil.current = performance.now() + CLICK_SUPPRESSION_MS;
    }
    if (pointers.current.size === 0) setIsInteracting(false);
  }

  useEffect(() => {
    if (!element) return undefined;

    function onWheel(event) {
      if (isControl(event.target) || pointers.current.size > 0
        || event.metaKey || (event.ctrlKey && !captureTrackpadPinch)) return;

      const { deltaX, deltaY, deltaMode } = event;
      const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? geometry.current.viewport.height : 1;
      const camera = current.current;
      const isZoom = event.ctrlKey || deltaMode !== 0 || (deltaX === 0 && Math.abs(deltaY) >= 40);

      event.preventDefault();
      if (isZoom) {
        const rate = event.ctrlKey ? 0.012 : 0.003;
        const zoom = camera.zoom * Math.exp(-clamp(deltaY * unit, -150, 150) * rate);
        zoomTo(zoom, localPoint(element, event.clientX, event.clientY));
      } else {
        commit({
          x: camera.x - deltaX * unit,
          y: camera.y - deltaY * unit,
          zoom: camera.zoom,
        });
      }

      setIsInteracting(true);
      clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => setIsInteracting(false), WHEEL_IDLE_MS);
    }

    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
      clearTimeout(wheelTimer.current);
    };
  }, [captureTrackpadPinch, commit, element, zoomTo]);

  const handlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: finishPointer,
    onPointerCancel: finishPointer,
    onLostPointerCapture: finishPointer,
    onPointerLeave(event) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) finishPointer(event);
    },
    onClickCapture(event) {
      if (!isControl(event.target) && event.detail > 0 && performance.now() < suppressClickUntil.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onDoubleClick(event) {
      if (isControl(event.target) || performance.now() < suppressClickUntil.current) return;
      event.preventDefault();
      zoomTo(current.current.zoom * 1.45, localPoint(event.currentTarget, event.clientX, event.clientY));
    },
    onDragStart(event) {
      if (!isControl(event.target)) event.preventDefault();
    },
  };

  return { ref: setElement, handlers, isInteracting, zoomTo, focusOn, reset };
}
