const EXIT_ANIMATION_MS = 300;
const MAX_TOASTS = 4;

let nextToastId = 1;
let toasts = [];
const listeners = new Set();
const autoDismissTimers = new Map();
const removeTimers = new Map();

function emit() {
  const snapshot = toasts.slice();
  listeners.forEach((listener) => listener(snapshot));
}

function clearTimer(map, id) {
  const timer = map.get(id);
  if (timer) {
    clearTimeout(timer);
    map.delete(id);
  }
}

function scheduleAutoDismiss(id, duration) {
  clearTimer(autoDismissTimers, id);
  if (!Number.isFinite(duration) || duration <= 0) return;

  const timer = setTimeout(() => {
    autoDismissTimers.delete(id);
    dismissToast(id);
  }, duration);

  autoDismissTimers.set(id, timer);
}

export function dismissToast(id) {
  clearTimer(autoDismissTimers, id);

  const target = toasts.find((item) => item.id === id);
  if (!target || target.closing) return;

  toasts = toasts.map((item) =>
    item.id === id ? { ...item, closing: true } : item
  );
  emit();

  clearTimer(removeTimers, id);
  const removeTimer = setTimeout(() => {
    removeTimers.delete(id);
    toasts = toasts.filter((item) => item.id !== id);
    emit();
  }, EXIT_ANIMATION_MS);

  removeTimers.set(id, removeTimer);
}

export function pauseToastTimer(id) {
  clearTimer(autoDismissTimers, id);
}

export function resumeToastTimer(id) {
  const target = toasts.find((item) => item.id === id);
  if (!target || target.closing) return;
  scheduleAutoDismiss(id, target.duration);
}

function addToast(message, { variant = 'info', duration, id: customId } = {}) {
  const text = typeof message === 'string' ? message.trim() : '';
  if (!text) return null;

  const resolvedDuration =
    duration !== undefined ? duration : variant === 'error' ? 6000 : 4500;

  const existing = toasts.find(
    (item) =>
      !item.closing &&
      ((customId && item.id === customId) ||
        (item.message === text && item.variant === variant))
  );

  if (existing) {
    toasts = toasts.map((item) =>
      item.id === existing.id
        ? { ...item, message: text, variant, duration: resolvedDuration }
        : item
    );
    scheduleAutoDismiss(existing.id, resolvedDuration);
    emit();
    return existing.id;
  }

  const id = customId || `toast-${nextToastId++}`;
  const entry = {
    id,
    message: text,
    variant,
    duration: resolvedDuration,
    closing: false,
  };

  toasts = [...toasts, entry];

  const activeToasts = toasts.filter((item) => !item.closing);
  if (activeToasts.length > MAX_TOASTS) {
    dismissToast(activeToasts[0].id);
  }

  scheduleAutoDismiss(id, resolvedDuration);
  emit();
  return id;
}

export const toast = {
  success: (message, options) =>
    addToast(message, { ...options, variant: 'success' }),
  error: (message, options) =>
    addToast(message, { ...options, variant: 'error' }),
  info: (message, options) =>
    addToast(message, { ...options, variant: 'info' }),
  dismiss: dismissToast,
};

export function getToasts() {
  return toasts;
}

export function subscribeToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
