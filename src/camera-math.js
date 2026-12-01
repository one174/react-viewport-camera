export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3.5;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function zoomAt(camera, requestedZoom, anchor = { x: 0, y: 0 }) {
  const zoom = clamp(requestedZoom, MIN_ZOOM, MAX_ZOOM);
  const ratio = zoom / camera.zoom;

  return {
    x: anchor.x - (anchor.x - camera.x) * ratio,
    y: anchor.y - (anchor.y - camera.y) * ratio,
    zoom,
  };
}

export function boundCamera(camera, plane, viewport) {
  const zoom = clamp(camera.zoom, MIN_ZOOM, MAX_ZOOM);
  const limitX = Math.max(0, (plane.width * zoom - viewport.width) / 2)
    + viewport.width * 0.28;
  const limitY = Math.max(0, (plane.height * zoom - viewport.height) / 2)
    + viewport.height * 0.24;

  return {
    x: clamp(camera.x, -limitX, limitX),
    y: clamp(camera.y, -limitY, limitY),
    zoom,
  };
}
