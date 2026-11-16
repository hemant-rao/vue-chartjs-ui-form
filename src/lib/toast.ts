import { reactive } from 'vue';
import type { NotifyType, Toast } from '../types/chart';

let nextId = 0;

export const toasts = reactive<Toast[]>([]);

export function dismissToast(id: number): void {
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index !== -1) toasts.splice(index, 1);
}

export function notify(
  message: string,
  type: NotifyType = 'success',
  duration = 2800,
): number {
  const id = ++nextId;
  toasts.push({ id, message, type });
  if (toasts.length > 4) toasts.shift();
  window.setTimeout(() => dismissToast(id), duration);
  return id;
}
