import { BootAnimationMark, Progress, useMessages, type BootAnimationName } from '@xyzos/desk-ui';
import { useCallback, useEffect, useState } from 'react';
import { docsMessages } from './locale';

const MINIMUM_DURATION = 450;
const FADE_DURATION = 350;
const PREVIEW_DURATION = 1350;

export function DocsBootSplash({
  animation,
  preview = false,
  onDone,
}: {
  animation: BootAnimationName;
  /** 外观设置里的全屏演示模式：定时自动淡出，点击或按 Esc 可提前退出。 */
  preview?: boolean;
  onDone?: () => void;
}) {
  const labels = useMessages(docsMessages).docs.boot;
  const [leaving, setLeaving] = useState(false);

  const dismiss = useCallback(() => {
    setLeaving(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(dismiss, preview ? PREVIEW_DURATION : MINIMUM_DURATION);
    return () => window.clearTimeout(timer);
  }, [dismiss, preview]);

  useEffect(() => {
    if (!preview) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dismiss, preview]);

  useEffect(() => {
    if (!leaving) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => onDone?.(), reduced ? 0 : FADE_DURATION);
    return () => window.clearTimeout(timer);
  }, [leaving, onDone]);

  const label = preview ? labels.preview : leaving ? labels.opening : labels.loading;
  return (
    <div
      className="docs-boot ds-boot-surface"
      data-boot-animation={animation}
      data-leaving={leaving || undefined}
      data-preview={preview || undefined}
      style={{ opacity: leaving ? 0 : 1 }}
      onClick={preview ? dismiss : undefined}
    >
      <div className="docs-boot-content">
        <BootAnimationMark variant={animation} className="docs-boot-mark" />
        <span role="status">{label}</span>
        <Progress size="sm" label={label} value={leaving ? 100 : undefined} showValue={false} />
        {preview && <span className="docs-boot-preview-hint">{labels.previewHint}</span>}
      </div>
    </div>
  );
}
