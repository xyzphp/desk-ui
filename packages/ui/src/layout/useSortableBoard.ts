import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createDragGhost, type DragGhost } from '../foundation/dragGhost';
import { useLabels } from '../foundation/ConfigProvider';
import { cx } from '../foundation/cx';

/** 一次移动：条目移到某列某条目之前（before 为 null 时放到列尾），或整列移到某列之前。 */
export type SortableBoardMove =
  | { type: 'item'; id: string; from: string; to: string; before: string | null; index: number }
  | { type: 'column'; id: string; before: string | null; index: number };

export interface SortableBoardLabels {
  /** 条目移动后的播报：条目名称、所在列名称、列内位置与总数。 */
  movedItem: (item: string, column: string, position: number, total: number) => string;
  movedColumn: (column: string, position: number, total: number) => string;
  cancelled: string;
  /** 键盘移动说明，宿主经 aria-describedby 关联到看板。 */
  instructions: string;
}

export interface SortableBoardOptions {
  /**
   * 看板结构的版本（例如按顺序拼出的列与条目 ID）。onMove 之后宿主更新数据、版本变化时，
   * 拖动留下的影子与占位才移除，条目从影子的位置弹回新位置；键盘移动后焦点也在这时回到移动的条目。
   * 只有内容变化、结构不变时保持同一个值，进行中的拖动不受影响。
   */
  version: unknown;
  /** 松手或键盘移动时回调一次；返回 false 表示宿主拒绝，条目回到原位。 */
  onMove: (move: SortableBoardMove) => boolean | void;
  /** 条目 ID 包含列标识时，返回移动后用于落位、播报和焦点恢复的 ID。 */
  destinationId?: (id: string, column: string) => string;
  /** 禁用时不开始新的拖动，进行中的拖动取消。 */
  disabled?: boolean;
  /** 鼠标 / 笔按下后移动多少像素才开始拖动，默认 4。 */
  threshold?: number;
  ghostClassName?: string;
  placeholderClassName?: string;
  labels?: Partial<SortableBoardLabels>;
}

export interface SortableBoardState {
  /** 挂到看板的滚动容器上。 */
  ref: (node: HTMLElement | null) => void;
  /** 正在拖动的条目或列；松手落位完成后回到 null。 */
  dragging: { type: 'item' | 'column'; id: string } | null;
  /** 移动完成或取消的播报，宿主放进 role="status" 的区域。 */
  message: string;
  instructions: string;
}

const COLUMN = '[data-board-column]';
const ITEMS = '[data-board-items]';
const ITEM = '[data-board-item]';
const HANDLE = '[data-board-column-handle]';
const BLOCKED =
  'input, textarea, select, option, [contenteditable]:not([contenteditable="false"]), [data-board-no-drag]';
const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const SLIDE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SPRING = 'cubic-bezier(0.34, 1.45, 0.64, 1)';
const EDGE = 56;
const MAX_SPEED = 18;
/** 宿主没有在这段时间内更新版本时，不再等待，直接收起影子。 */
const PENDING_LIMIT = 1200;

type Kind = 'item' | 'column';
type Point = { x: number; y: number };
type Latest = { options: SortableBoardOptions; labels: SortableBoardLabels };

interface Press {
  type: Kind;
  id: string;
  source: HTMLElement;
  pointer: number;
  start: Point;
}

interface Drag extends Press {
  sources: HTMLElement[];
  destination?: string;
  from: string;
  originBefore: string | null;
  placeholder: HTMLElement;
  ghost: DragGhost;
  point: Point;
  dirty: boolean;
  frame: number;
  phase: 'active' | 'settling' | 'pending';
  timer?: ReturnType<typeof setTimeout>;
  scroller?: HTMLElement | null;
}

const escapeValue = (value: string) => value.replace(/["\\]/g, '\\$&');

function nextMatching(element: Element, selector: string, skip: readonly Element[]) {
  let next = element.nextElementSibling;
  while (next && (skip.includes(next) || !next.matches(selector))) next = next.nextElementSibling;
  return next as HTMLElement | null;
}

function childrenMatching(parent: Element | null | undefined, selector: string) {
  return parent ? (Array.from(parent.children).filter((child) => child.matches(selector)) as HTMLElement[]) : [];
}

function nameOf(element: Element | null | undefined) {
  if (!element) return '';
  return (
    element.getAttribute('data-board-label') ||
    element.getAttribute('aria-label') ||
    (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80)
  );
}

function stripBoardAttributes(root: HTMLElement) {
  for (const node of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const attribute of Array.from(node.attributes)) {
      if (attribute.name.startsWith('data-board-')) node.removeAttribute(attribute.name);
    }
  }
}

function edgeSpeed(position: number, start: number, end: number) {
  const zone = Math.min(EDGE, (end - start) / 4);
  if (zone <= 0) return 0;
  const ease = (depth: number) => MAX_SPEED * Math.min(1, depth / zone) ** 2;
  if (position < start + zone) return -ease(start + zone - position);
  if (position > end - zone) return ease(position - (end - zone));
  return 0;
}

function step(speed: number) {
  return speed ? Math.sign(speed) * Math.max(1, Math.round(Math.abs(speed))) : 0;
}

function createBoardController(
  root: HTMLElement,
  latest: RefObject<Latest>,
  setDragging: (value: SortableBoardState['dragging']) => void,
  setMessage: (value: string) => void,
) {
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  const animations = new Map<HTMLElement, Animation>();
  let press: Press | null = null;
  let drag: Drag | null = null;
  let refocus: { type: Kind; id: string; focus: string | null } | null = null;
  let clearClickSuppress: (() => void) | null = null;
  let listening = false;

  const options = () => latest.current.options;
  const frame = (callback: () => void) =>
    typeof view.requestAnimationFrame === 'function'
      ? view.requestAnimationFrame(callback)
      : view.setTimeout(callback, 16);
  const cancelFrame = (handle: number) =>
    typeof view.cancelAnimationFrame === 'function' ? view.cancelAnimationFrame(handle) : view.clearTimeout(handle);
  const motion = () => !view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const animate = (element: Element, keyframes: Keyframe[], timing: KeyframeAnimationOptions) =>
    typeof element.animate === 'function' && motion() ? element.animate(keyframes, timing) : null;

  const find = (type: Kind, id: string) =>
    root.querySelector<HTMLElement>(
      type === 'item' ? `[data-board-item="${escapeValue(id)}"]` : `[data-board-column="${escapeValue(id)}"]`,
    );

  /** 布局位置：去掉让位动画正在施加的位移，命中判断不随动画抖动。 */
  const layoutRect = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const animation = animations.get(element);
    if (!animation || animation.playState !== 'running') return rect;
    const values = /matrix\(([^)]+)\)/.exec(view.getComputedStyle(element).transform)?.[1]?.split(',').map(Number);
    const dx = values?.[4] || 0;
    const dy = values?.[5] || 0;
    return { left: rect.left - dx, right: rect.right - dx, top: rect.top - dy, width: rect.width, height: rect.height };
  };

  /** FLIP：记下当前位置，改动 DOM，再让受影响的元素从旧位置滑到新位置。 */
  const shift = (elements: readonly HTMLElement[], mutate: () => void) => {
    if (!motion()) {
      mutate();
      return;
    }
    const first = elements.map((element) => element.getBoundingClientRect());
    mutate();
    elements.forEach((element, index) => {
      animations.get(element)?.cancel();
      animations.delete(element);
      const last = element.getBoundingClientRect();
      const dx = first[index]!.left - last.left;
      const dy = first[index]!.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      const animation = animate(
        element,
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
        {
          duration: 180,
          easing: SLIDE,
        },
      );
      if (!animation) return;
      animations.set(element, animation);
      const release = () => {
        if (animations.get(element) === animation) animations.delete(element);
      };
      animation.addEventListener('finish', release);
      animation.addEventListener('cancel', release);
    });
  };

  const announce = (type: Kind, id: string) => {
    const element = find(type, id);
    if (!element) return;
    const { labels } = latest.current;
    if (type === 'item') {
      const column = element.closest(COLUMN);
      const items = childrenMatching(element.parentElement, ITEM);
      setMessage(labels.movedItem(nameOf(element), nameOf(column), items.indexOf(element) + 1, items.length));
    } else {
      const columns = childrenMatching(element.parentElement, COLUMN);
      setMessage(labels.movedColumn(nameOf(element), columns.indexOf(element) + 1, columns.length));
    }
  };

  const listen = () => {
    if (listening) return;
    listening = true;
    doc.addEventListener('pointermove', onPointerMove);
    doc.addEventListener('pointerup', onPointerUp);
    doc.addEventListener('pointercancel', onPointerCancel);
    doc.addEventListener('keydown', onDocumentKeyDown, true);
    doc.addEventListener('selectstart', onSelectStart);
    view.addEventListener('blur', onBlur);
  };

  const unlisten = () => {
    if (!listening) return;
    listening = false;
    doc.removeEventListener('pointermove', onPointerMove);
    doc.removeEventListener('pointerup', onPointerUp);
    doc.removeEventListener('pointercancel', onPointerCancel);
    doc.removeEventListener('keydown', onDocumentKeyDown, true);
    doc.removeEventListener('selectstart', onSelectStart);
    view.removeEventListener('blur', onBlur);
  };

  const releasePointer = (pointer: number) => {
    try {
      if (root.hasPointerCapture?.(pointer)) root.releasePointerCapture(pointer);
    } catch {
      // 浏览器可能已经释放了指针。
    }
  };

  /** 收起影子与占位，显示真实条目；之后的显示完全交给宿主的数据。 */
  const cleanup = (current: Drag) => {
    cancelFrame(current.frame);
    if (current.timer) clearTimeout(current.timer);
    releasePointer(current.pointer);
    current.ghost.destroy();
    current.placeholder.remove();
    for (const source of current.sources) source.removeAttribute('data-board-source');
    find(current.type, current.id)?.removeAttribute('data-board-source');
    root.removeAttribute('data-board-dragging');
    if (drag === current) {
      drag = null;
      unlisten();
      setDragging(null);
    }
  };

  /** 影子从当前位置弹到占位处；done 在动画结束（或没有动画）时调用。 */
  const settle = (current: Drag, done?: () => void) => {
    const element = current.ghost.element;
    const target = current.placeholder.getBoundingClientRect();
    const from = element.style.transform;
    current.ghost.move({
      x: target.left + current.ghost.offset.x,
      y: target.top + current.ghost.offset.y,
    });
    const style = view.getComputedStyle(element);
    const animation = animate(
      element,
      [
        { transform: from, rotate: style.rotate || 'none', scale: style.scale || 'none' },
        { transform: element.style.transform, rotate: '0deg', scale: '1' },
      ],
      { duration: 260, easing: SPRING, fill: 'forwards' },
    );
    if (!done) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      done();
    };
    if (!animation) {
      finish();
      return;
    }
    animation.addEventListener('finish', finish);
    // 页面在后台时动画可能迟迟不结束，到点也收起。
    setTimeout(finish, 400);
  };

  /** 宿主已按 onMove 更新数据：真实条目从影子的位置弹回它的新位置。 */
  const land = (current: Drag) => {
    const ghostRect = current.ghost.element.getBoundingClientRect();
    const rotate = view.getComputedStyle(current.ghost.element).rotate;
    cleanup(current);
    const destinationId = (id: string) =>
      current.destination ? (options().destinationId?.(id, current.destination) ?? id) : id;
    for (const source of current.sources) {
      const element = find(current.type, destinationId(source.dataset.boardItem ?? current.id));
      if (!element) continue;
      const rect = element.getBoundingClientRect();
      const dx = ghostRect.left + ghostRect.width / 2 - (rect.left + rect.width / 2);
      const dy = ghostRect.top + ghostRect.height / 2 - (rect.top + rect.height / 2);
      if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) {
        animate(
          element,
          [
            { transform: `translate(${dx}px, ${dy}px)`, rotate: rotate && rotate !== 'none' ? rotate : '0deg' },
            { transform: 'translate(0, 0)', rotate: '0deg' },
          ],
          { duration: 260, easing: SPRING },
        );
      }
    }
    announce(current.type, destinationId(current.id));
  };

  const itemsOf = (container: Element | null | undefined) =>
    childrenMatching(container, ITEM).filter((element) => !element.hasAttribute('data-board-source'));

  const retargetItem = (current: Drag) => {
    const columns = Array.from(root.querySelectorAll<HTMLElement>(COLUMN)).filter(
      (column) => column.querySelector(ITEMS) && column.getBoundingClientRect().width > 0,
    );
    let column: HTMLElement | undefined;
    let distance = Infinity;
    for (const candidate of columns) {
      const rect = layoutRect(candidate);
      const gap = current.point.x < rect.left ? rect.left - current.point.x : Math.max(0, current.point.x - rect.right);
      if (gap < distance) {
        distance = gap;
        column = candidate;
      }
    }
    const container = column?.querySelector<HTMLElement>(ITEMS);
    if (!container) return;
    const items = itemsOf(container);
    const below =
      items.find((element) => {
        const rect = layoutRect(element);
        return rect.top + rect.height / 2 > current.point.y;
      }) ?? null;
    const { placeholder } = current;
    if (placeholder.parentElement === container && nextMatching(placeholder, ITEM, current.sources) === below) return;
    const previous = placeholder.parentElement;
    const affected = previous === container ? items : [...itemsOf(previous), ...items];
    shift(affected, () => {
      if (below) below.before(placeholder);
      else if (items.length) items[items.length - 1]!.after(placeholder);
      else container.prepend(placeholder);
    });
    if (previous !== container) current.scroller = undefined;
  };

  const retargetColumn = (current: Drag) => {
    const { source, placeholder } = current;
    const all = childrenMatching(source.parentElement, COLUMN);
    const columns = all.filter((column) => column !== source);
    const sourceIndex = all.indexOf(source);
    let low = -1;
    let high = columns.length;
    all.forEach((column, index) => {
      if (!column.hasAttribute('data-board-locked')) return;
      if (index < sourceIndex) low = columns.indexOf(column);
      else if (index > sourceIndex && high === columns.length) high = columns.indexOf(column);
    });
    let target = columns.findIndex((column) => {
      const rect = layoutRect(column);
      return rect.left + rect.width / 2 > current.point.x;
    });
    if (target < 0) target = columns.length;
    target = Math.min(Math.max(target, low + 1), high);
    const before = columns[target] ?? null;
    if (nextMatching(placeholder, COLUMN, [source]) === before) return;
    shift(columns, () => {
      if (before) before.before(placeholder);
      else if (columns.length) columns[columns.length - 1]!.after(placeholder);
      else source.before(placeholder);
    });
  };

  const retarget = (current: Drag) => {
    if (current.type === 'item') retargetItem(current);
    else retargetColumn(current);
  };

  const scrollParent = (start: Element | null) => {
    for (let element = start; element && root.contains(element); element = element.parentElement) {
      if (!(element instanceof HTMLElement) || element.scrollHeight <= element.clientHeight + 1) continue;
      const overflow = view.getComputedStyle(element).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') return element;
    }
    return null;
  };

  const autoscroll = (current: Drag) => {
    let moved = false;
    const { x, y } = current.point;
    if (root.scrollWidth > root.clientWidth + 1) {
      const rect = root.getBoundingClientRect();
      const speed = step(edgeSpeed(x, rect.left, rect.right));
      if (speed) {
        const before = root.scrollLeft;
        root.scrollLeft = before + speed;
        moved ||= root.scrollLeft !== before;
      }
    }
    if (current.scroller === undefined) {
      current.scroller = scrollParent(current.type === 'item' ? current.placeholder.parentElement : root);
    }
    const scroller = current.scroller;
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      const speed = x >= rect.left && x <= rect.right ? step(edgeSpeed(y, rect.top, rect.bottom)) : 0;
      if (speed) {
        const before = scroller.scrollTop;
        scroller.scrollTop = before + speed;
        moved ||= scroller.scrollTop !== before;
      }
    }
    return moved;
  };

  const tick = () => {
    const current = drag;
    if (!current || current.phase !== 'active') return;
    const scrolled = autoscroll(current);
    if (current.dirty || scrolled) {
      current.dirty = false;
      retarget(current);
    }
    current.frame = frame(tick);
  };

  const begin = (started: Press, point: Point) => {
    const { source } = started;
    const rect = source.getBoundingClientRect();
    const placeholder = doc.createElement('div');
    placeholder.className = cx(
      'ds-board-placeholder',
      started.type === 'column' && 'ds-board-placeholder--column',
      options().placeholderClassName,
    );
    placeholder.setAttribute('data-board-placeholder', started.type);
    placeholder.setAttribute('aria-hidden', 'true');
    placeholder.style.height = `${rect.height}px`;
    if (started.type === 'column') placeholder.style.width = `${rect.width}px`;
    const ghost = createDragGhost(source, started.start, {
      host: root,
      className: cx('ds-board-ghost', started.type === 'column' && 'ds-board-ghost--column', options().ghostClassName),
    });
    stripBoardAttributes(ghost.element);
    const sources =
      started.type === 'item' && source.hasAttribute('data-board-selected')
        ? Array.from(root.querySelectorAll<HTMLElement>('[data-board-item][data-board-selected]'))
        : [source];
    if (sources.length > 1) {
      ghost.element.dataset.boardCount = String(sources.length);
      placeholder.dataset.boardCount = String(sources.length);
      const badge = doc.createElement('span');
      badge.className = 'ds-board-count';
      badge.textContent = String(sources.length);
      ghost.element.append(badge);
      for (const item of sources.filter((item) => item !== source).slice(0, 2)) {
        const bounds = item.getBoundingClientRect();
        const layer = doc.createElement('div');
        layer.className = 'ds-board-stack-layer';
        ghost.element.prepend(layer);
        animate(
          layer,
          [
            { translate: `${bounds.left - rect.left}px ${bounds.top - rect.top}px`, opacity: 0.45 },
            { translate: '0px 0px', opacity: 1 },
          ],
          { duration: 190, easing: SPRING },
        );
      }
    }
    const originBefore = nextMatching(source, started.type === 'item' ? ITEM : COLUMN, sources);
    const from = started.type === 'item' ? (source.closest<HTMLElement>(COLUMN)?.dataset.boardColumn ?? '') : '';
    source.before(placeholder);
    for (const item of sources) item.setAttribute('data-board-source', '');
    root.setAttribute('data-board-dragging', started.type);
    try {
      root.setPointerCapture?.(started.pointer);
    } catch {
      // 合成事件没有可捕获的指针；文档级监听仍然生效。
    }
    doc.getSelection?.()?.removeAllRanges();
    ghost.move(point);
    const style = view.getComputedStyle(ghost.element);
    animate(
      ghost.element,
      [
        { rotate: '0deg', scale: '1' },
        { rotate: style.rotate || 'none', scale: style.scale || 'none' },
      ],
      { duration: 160, easing: SPRING },
    );
    drag = {
      ...started,
      sources,
      from,
      originBefore:
        originBefore?.getAttribute(started.type === 'item' ? 'data-board-item' : 'data-board-column') ?? null,
      placeholder,
      ghost,
      point,
      dirty: true,
      frame: 0,
      phase: 'active',
    };
    press = null;
    setMessage('');
    setDragging({ type: started.type, id: started.id });
    drag.frame = frame(tick);
  };

  const finalMove = (current: Drag): SortableBoardMove | null => {
    const { placeholder, source } = current;
    if (current.type === 'item') {
      const container = placeholder.parentElement;
      const to = container?.closest<HTMLElement>(COLUMN)?.dataset.boardColumn;
      if (!container || !to) return null;
      const before = nextMatching(placeholder, ITEM, current.sources)?.dataset.boardItem ?? null;
      if (current.sources.length === 1 && to === current.from && before === current.originBefore) return null;
      const items = itemsOf(container);
      const index = before ? items.findIndex((element) => element.dataset.boardItem === before) : items.length;
      return { type: 'item', id: current.id, from: current.from, to, before, index };
    }
    const before = nextMatching(placeholder, COLUMN, [source])?.dataset.boardColumn ?? null;
    if (before === current.originBefore) return null;
    const columns = childrenMatching(source.parentElement, COLUMN).filter((column) => column !== source);
    const index = before ? columns.findIndex((column) => column.dataset.boardColumn === before) : columns.length;
    return { type: 'column', id: current.id, before, index };
  };

  /** 取消：占位回到原处，影子弹回去再收起。 */
  const cancelDrag = (current: Drag, announceCancel = true) => {
    cancelFrame(current.frame);
    if (!current.source.isConnected || !current.placeholder.isConnected) {
      cleanup(current);
      return;
    }
    current.phase = 'settling';
    releasePointer(current.pointer);
    const affected =
      current.type === 'item'
        ? [...itemsOf(current.placeholder.parentElement), ...itemsOf(current.source.parentElement)]
        : childrenMatching(current.source.parentElement, COLUMN).filter((column) => column !== current.source);
    shift([...new Set(affected)], () => current.source.before(current.placeholder));
    settle(current, () => cleanup(current));
    if (announceCancel) setMessage(latest.current.labels.cancelled);
  };

  const suppressClick = () => {
    clearClickSuppress?.();
    const handler = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      clear();
    };
    const timer = view.setTimeout(() => clear(), 0);
    const clear = () => {
      view.clearTimeout(timer);
      view.removeEventListener('click', handler, { capture: true });
      if (clearClickSuppress === clear) clearClickSuppress = null;
    };
    clearClickSuppress = clear;
    view.addEventListener('click', handler, { capture: true, once: true });
  };

  function onPointerDown(event: PointerEvent) {
    if (press || drag || options().disabled || event.button !== 0 || event.isPrimary === false) return;
    if (event.pointerType === 'touch' || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !root.contains(target)) return;
    const blocked = target.closest(BLOCKED);
    if (blocked && root.contains(blocked)) return;
    const item = target.closest<HTMLElement>(ITEM);
    let started: Omit<Press, 'pointer' | 'start'> | null = null;
    if (item && root.contains(item) && item.parentElement?.matches(ITEMS)) {
      started = { type: 'item', id: item.dataset.boardItem ?? '', source: item };
    } else {
      const column = target.closest(HANDLE)?.closest<HTMLElement>(COLUMN);
      if (column && root.contains(column) && !column.hasAttribute('data-board-locked')) {
        started = { type: 'column', id: column.dataset.boardColumn ?? '', source: column };
      }
    }
    if (!started?.id) return;
    press = { ...started, pointer: event.pointerId, start: { x: event.clientX, y: event.clientY } };
    listen();
  }

  function onPointerMove(event: PointerEvent) {
    const point = { x: event.clientX, y: event.clientY };
    if (press && event.pointerId === press.pointer) {
      const threshold = options().threshold ?? 4;
      if (Math.hypot(point.x - press.start.x, point.y - press.start.y) < threshold) return;
      if (options().disabled || !press.source.isConnected) {
        press = null;
        unlisten();
        return;
      }
      begin(press, point);
      return;
    }
    if (!drag || drag.phase !== 'active' || event.pointerId !== drag.pointer) return;
    event.preventDefault();
    drag.point = point;
    drag.ghost.move(point);
    drag.dirty = true;
  }

  function onPointerUp(event: PointerEvent) {
    if (press && event.pointerId === press.pointer) {
      press = null;
      unlisten();
      return;
    }
    const current = drag;
    if (!current || current.phase !== 'active' || event.pointerId !== current.pointer) return;
    suppressClick();
    current.point = { x: event.clientX, y: event.clientY };
    retarget(current);
    cancelFrame(current.frame);
    releasePointer(current.pointer);
    const move = finalMove(current);
    current.phase = 'settling';
    if (!move) {
      settle(current, () => cleanup(current));
      return;
    }
    current.phase = 'pending';
    if (move.type === 'item') current.destination = move.to;
    const accepted = options().onMove(move) !== false;
    if (drag !== current) return;
    if (!accepted) {
      cancelDrag(current, false);
      return;
    }
    settle(current);
    current.timer = setTimeout(() => {
      if (drag === current) cleanup(current);
    }, PENDING_LIMIT);
  }

  function onPointerCancel(event: PointerEvent) {
    if (press && event.pointerId === press.pointer) {
      press = null;
      unlisten();
    } else if (drag?.phase === 'active' && event.pointerId === drag.pointer) cancelDrag(drag);
  }

  function onDocumentKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    if (drag?.phase === 'active') {
      event.preventDefault();
      event.stopPropagation();
      cancelDrag(drag);
    } else if (press) {
      press = null;
      unlisten();
    }
  }

  function onSelectStart(event: Event) {
    if (drag) event.preventDefault();
  }

  function onBlur() {
    if (drag?.phase === 'active') cancelDrag(drag);
    else if (press) {
      press = null;
      unlisten();
    }
  }

  function onDragStart(event: DragEvent) {
    if (press || drag) event.preventDefault();
  }

  const keyboardMove = (target: Element, key: string): SortableBoardMove | null => {
    const item = target.closest<HTMLElement>(ITEM);
    if (item && root.contains(item) && item.parentElement?.matches(ITEMS)) {
      const column = item.closest<HTMLElement>(COLUMN);
      const from = column?.dataset.boardColumn;
      const id = item.dataset.boardItem;
      if (!column || !from || !id) return null;
      const items = childrenMatching(item.parentElement, ITEM);
      const index = items.indexOf(item);
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        const next = key === 'ArrowUp' ? index - 1 : index + 1;
        if (next < 0 || next >= items.length) return null;
        const rest = items.filter((element) => element !== item);
        const before = rest[next]?.dataset.boardItem ?? null;
        return { type: 'item', id, from, to: from, before, index: next };
      }
      const columns = childrenMatching(column.parentElement, COLUMN).filter((element) => element.querySelector(ITEMS));
      const adjacent = columns[columns.indexOf(column) + (key === 'ArrowLeft' ? -1 : 1)];
      const to = adjacent?.dataset.boardColumn;
      if (!adjacent || !to) return null;
      const targetItems = childrenMatching(adjacent.querySelector(ITEMS), ITEM);
      const position = Math.min(index, targetItems.length);
      return { type: 'item', id, from, to, before: targetItems[position]?.dataset.boardItem ?? null, index: position };
    }
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return null;
    const column = target.closest(HANDLE)?.closest<HTMLElement>(COLUMN);
    const id = column?.dataset.boardColumn;
    if (!column || !id || !root.contains(column) || column.hasAttribute('data-board-locked')) return null;
    const columns = childrenMatching(column.parentElement, COLUMN);
    const index = columns.indexOf(column);
    const neighbour = columns[index + (key === 'ArrowLeft' ? -1 : 1)];
    if (!neighbour || neighbour.hasAttribute('data-board-locked')) return null;
    const rest = columns.filter((element) => element !== column);
    const next = key === 'ArrowLeft' ? index - 1 : index + 1;
    return { type: 'column', id, before: rest[next]?.dataset.boardColumn ?? null, index: next };
  };

  function onKeyDown(event: KeyboardEvent) {
    if (drag || press || event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) || options().disabled) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(BLOCKED)) return;
    const move = keyboardMove(target, event.key);
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    refocus = {
      type: move.type,
      id: move.type === 'item' ? (options().destinationId?.(move.id, move.to) ?? move.id) : move.id,
      focus: target.closest('[data-board-focus]')?.getAttribute('data-board-focus') ?? null,
    };
    if (options().onMove(move) === false) refocus = null;
  }

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('dragstart', onDragStart);

  return {
    /** 版本变化：落下等待中的拖动，检查进行中的拖动是否还有效，并把键盘移动的焦点还回去。 */
    versionChanged() {
      const current = drag;
      if (current?.phase === 'pending') land(current);
      else if (current && (!current.source.isConnected || !current.placeholder.isConnected)) cleanup(current);
      else if (current?.phase === 'active') {
        current.scroller = undefined;
        current.dirty = true;
      }
      const focus = refocus;
      refocus = null;
      if (!focus) return;
      const element = find(focus.type, focus.id);
      if (!element) return;
      const scope = (focus.type === 'column' && element.querySelector<HTMLElement>(HANDLE)) || element;
      const target =
        (focus.focus && element.querySelector<HTMLElement>(`[data-board-focus="${escapeValue(focus.focus)}"]`)) ||
        (scope.tabIndex >= 0 ? scope : scope.querySelector<HTMLElement>(FOCUSABLE)) ||
        element;
      target.focus({ preventScroll: true });
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      announce(focus.type, focus.id);
    },
    cancel() {
      if (press) {
        press = null;
        unlisten();
      }
      if (drag?.phase === 'active') cancelDrag(drag);
    },
    destroy() {
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('dragstart', onDragStart);
      clearClickSuppress?.();
      press = null;
      if (drag) cleanup(drag);
      unlisten();
      animations.forEach((animation) => animation.cancel());
      animations.clear();
    },
  };
}

/**
 * 看板拖动排序：条目在列内与列之间移动，整列横向移动。按 data 属性约定工作，不接管渲染：
 * 看板容器挂 `ref`；列为同级的 `[data-board-column="id"]`（`data-board-locked` 固定且形成边界），
 * 列头拖动区为 `[data-board-column-handle]`；条目是 `[data-board-items]` 的直接子元素 `[data-board-item="id"]`；
 * `[data-board-no-drag]` 与输入控件不开始拖动。
 */
export function useSortableBoard(options: SortableBoardOptions): SortableBoardState {
  const labels = useLabels('sortableBoard', options.labels);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [dragging, setDragging] = useState<SortableBoardState['dragging']>(null);
  const [message, setMessage] = useState('');
  const latest = useRef<Latest>({ options, labels });
  const controller = useRef<ReturnType<typeof createBoardController> | null>(null);
  useLayoutEffect(() => {
    latest.current = { options, labels };
  });
  useEffect(() => {
    if (!node) return;
    const current = createBoardController(node, latest, setDragging, setMessage);
    controller.current = current;
    return () => {
      current.destroy();
      if (controller.current === current) controller.current = null;
    };
  }, [node]);
  useLayoutEffect(() => {
    controller.current?.versionChanged();
  }, [options.version]);
  useLayoutEffect(() => {
    if (options.disabled) controller.current?.cancel();
  }, [options.disabled]);
  return { ref: setNode, dragging, message, instructions: labels.instructions };
}
