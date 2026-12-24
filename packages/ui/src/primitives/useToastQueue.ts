import { useCallback, useEffect, useId, useRef, useState } from 'react';

export type ToastCloseReason = 'timeout' | 'dismiss' | 'activate' | 'action' | 'clear' | 'overflow';
export type ToastTone = 'info' | 'success' | 'warning' | 'error';
export interface ToastOptions {
  /** 传入相同 id 时原地更新已有消息并重新计时，例如从“正在下载”变成“已下载”；更新后使用新的回调。 */
  id?: string;
  title: string;
  message?: string;
  tone?: ToastTone;
  /** 处理中：图标转动，默认不自动关闭。 */
  busy?: boolean;
  /** 消息里的一个操作，例如“撤销”；点击后关闭消息。 */
  action?: { label: string; onAction: () => void };
  /** 毫秒；0 表示持续显示，直到宿主或用户关闭。默认 5 秒，带操作时 8 秒。 */
  duration?: number;
  onActivate?: () => void;
  onOpen?: () => void;
  onClose?: (reason: ToastCloseReason) => void;
}
export interface ToastEntry extends ToastOptions {
  id: string;
  /** 每次显示的唯一编号；关闭后用同一 id 再次提示时不同。 */
  serial?: number;
  /** 原地更新的次数，变化时重新计时。 */
  version?: number;
}
export interface ToastController {
  notify: (options: ToastOptions) => string;
  dismiss: (id: string, reason?: ToastCloseReason) => void;
  clear: () => void;
}

/** 所有修改在事件或 effect 中执行；队列引用允许同一事件连续入队与立即取消。 */
export function useToastQueue() {
  const prefix = useId();
  const sequence = useRef(0);
  const queue = useRef<ToastEntry[]>([]);
  const [entries, setEntries] = useState<ToastEntry[]>([]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; queue.current = []; };
  }, []);
  const dismiss = useCallback((id: string, reason: ToastCloseReason = 'dismiss') => {
    if (!mounted.current) return;
    const item = queue.current.find((entry) => entry.id === id);
    if (!item) return;
    queue.current = queue.current.filter((entry) => entry.id !== id);
    setEntries(queue.current);
    item.onClose?.(reason);
  }, []);
  const notify = useCallback((options: ToastOptions) => {
    if (!mounted.current) return `${prefix}-${++sequence.current}`;
    const update = options.id ? queue.current.findIndex((entry) => entry.id === options.id) : -1;
    if (update >= 0) {
      const { serial, version = 0 } = queue.current[update]!;
      const next = queue.current.slice();
      next[update] = { ...options, id: options.id!, serial, version: version + 1 };
      queue.current = next;
      setEntries(next);
      return options.id!;
    }
    const tone = options.tone ?? 'info';
    const message = options.message ?? '';
    const isFailure = (value: ToastTone) => value === 'error' || value === 'warning';
    // 自带 id、按钮或处理中的消息各自独立，不与文案相同的消息合并。
    const separate = (value: ToastOptions) => value.onActivate || value.action || value.busy;
    const existingIndex = options.id ? -1 : queue.current.findIndex(
      (entry) =>
        entry.title === options.title &&
        (entry.message ?? '') === message &&
        !separate(entry) &&
        !separate(options) &&
        ((entry.tone ?? 'info') === tone || (isFailure(entry.tone ?? 'info') && isFailure(tone))),
    );
    if (existingIndex >= 0) {
      const existing = queue.current[existingIndex]!;
      if (existing.tone === 'warning' && tone === 'error') {
        const next = queue.current.slice();
        next[existingIndex] = { ...existing, tone: 'error' };
        queue.current = next;
        setEntries(next);
      }
      return existing.id;
    }
    const serial = ++sequence.current;
    const id = options.id ?? `${prefix}-${serial}`;
    const next = [...queue.current, { ...options, id, serial }];
    const removed = next.length > 50 ? next.shift() : undefined;
    queue.current = next;
    setEntries(next);
    removed?.onClose?.('overflow');
    return id;
  }, [prefix]);
  const clear = useCallback(() => {
    if (!mounted.current) return;
    const previous = queue.current;
    queue.current = [];
    setEntries([]);
    previous.forEach((entry) => entry.onClose?.('clear'));
  }, []);
  return { entries, notify, dismiss, clear };
}
