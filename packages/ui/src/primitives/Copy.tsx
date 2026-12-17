import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import type { CopyButtonLabels } from '../foundation/locale';
import { Button, type ButtonProps } from './Button';
import { Input, type InputProps } from './Field';
import { useCopyFeedback, type CopyHandler } from './useCopyFeedback';

export interface CopyButtonProps extends Omit<ButtonProps, 'children' | 'icon' | 'onClick' | 'onCopy'> {
  text: string;
  onCopy: CopyHandler;
  onCopied?: () => void;
  onCopyError?: (error: unknown) => void;
  labels?: Partial<CopyButtonLabels>;
}

/** 注入复制能力；无剪贴板权限请求、后台读取或自动复制。 */
export function CopyButton({
  text,
  onCopy,
  onCopied,
  onCopyError,
  labels: overrides,
  disabled,
  className,
  ...rest
}: CopyButtonProps) {
  const labels = useLabels('copyButton', overrides);
  const { state, copy } = useCopyFeedback(text, onCopy, onCopied, onCopyError);
  const message = state === 'copied' ? labels.copied : state === 'error' ? labels.failed : '';
  return (
    <span className={cx('ds-copy-action', state === 'copied' && 'is-copied', className)}>
      <Button
        {...rest}
        disabled={disabled || state === 'pending'}
        aria-busy={state === 'pending' || undefined}
        icon={state === 'copied' ? 'check' : 'copy'}
        onClick={() => {
          void copy();
        }}
      >
        {state === 'pending' ? labels.copying : state === 'copied' ? labels.copied : labels.copy}
      </Button>
      <span className="ds-copy-feedback" role={state === 'error' ? 'alert' : 'status'} aria-live="polite">
        {message}
      </span>
    </span>
  );
}

export interface CopyFieldProps extends Omit<
  InputProps,
  'type' | 'value' | 'defaultValue' | 'readOnly' | 'onChange' | 'onCopy'
> {
  value: string;
  onCopy: CopyHandler;
  onCopied?: () => void;
  onCopyError?: (error: unknown) => void;
  labels?: Partial<CopyButtonLabels>;
}

/** 可选择的只读文字与复制动作；标签可通过 Field 关联。 */
export function CopyField({ value, onCopy, onCopied, onCopyError, labels, className, style, ...rest }: CopyFieldProps) {
  return (
    <div className={cx('ds-copy-field', className)} style={style}>
      <Input {...rest} value={value} readOnly />
      <CopyButton
        text={value}
        onCopy={onCopy}
        onCopied={onCopied}
        onCopyError={onCopyError}
        labels={labels}
        disabled={rest.disabled}
      />
    </div>
  );
}

export interface CodeBlockLabels {
  code: string;
}
export interface CodeBlockProps extends Omit<ComponentProps<'figure'>, 'children' | 'onCopy'> {
  code: string;
  /** 同一卡片内位于标题与代码上方的补充操作。 */
  header?: ReactNode;
  label?: string;
  language?: string;
  /** inset 使用面板内嵌的深色内容区。 */
  variant?: 'default' | 'inset';
  /** 嵌入已有面板时可关闭外框，内容区仍保留自身样式。 */
  bordered?: boolean;
  wrap?: boolean;
  /** 内容区最大高度（像素）；none 让内容自然展开，由外层页面管理滚动。 */
  maxHeight?: number | 'none';
  onCopy?: CopyHandler;
  copyLabels?: Partial<CopyButtonLabels>;
  labels?: Partial<CodeBlockLabels>;
}

/** 仅渲染转义文字，语言标签不触发执行、网络请求或语法高亮依赖。 */
export function CodeBlock({
  code,
  header,
  label,
  language,
  variant = 'default',
  bordered = true,
  wrap = false,
  maxHeight,
  onCopy,
  copyLabels,
  labels: overrides,
  className,
  ...rest
}: CodeBlockProps) {
  const labels = useLabels('codeBlock', overrides);
  const name = label ?? labels.code;
  const inset = variant === 'inset';
  return (
    <figure
      {...rest}
      className={cx(
        'ds-code-block',
        inset && 'ds-code-block--inset',
        !bordered && 'ds-code-block--borderless',
        wrap && 'is-wrapped',
        className,
      )}
    >
      {header && <div className="ds-code-summary">{header}</div>}
      <figcaption className={cx('ds-code-head', inset && 'ds-code-head--inset')}>
        <span>{name}</span>
        {language && <span className="ds-code-language">{language}</span>}
        {onCopy && (
          <CopyButton text={code} onCopy={onCopy} labels={copyLabels} size="sm" variant={inset ? 'default' : 'quiet'} />
        )}
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={name}
        className={cx('ds-code-content', 'ds-scrollable', inset && 'ds-code-content--inset')}
        style={{ maxHeight }}
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}
