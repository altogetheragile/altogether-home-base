import { useEffect, useRef } from 'react';

/**
 * A textarea that grows to fit its content so nothing is clipped on screen.
 * Coached editors used fixed-height, resize-none textareas, which hid any text
 * past the visible rows. Use this wherever a coached value can run long.
 */
export function AutoTextarea({ value, onChange, className, placeholder, rows = 2, title, 'aria-label': ariaLabel, onKeyDown, onPaste, autoFocus }: {
  value: string;
  /** A box with no visible label still needs a name for a screen reader. */
  'aria-label'?: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  className?: string;
  placeholder?: string;
  rows?: number;
  /** Shown on hover: a hint such as what else this is called. */
  title?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const grow = () => {
    const el = ref.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }
  };
  useEffect(grow, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      placeholder={placeholder}
      onChange={(e) => { onChange(e); grow(); }}
      rows={rows}
      aria-label={ariaLabel}
      title={title}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      autoFocus={autoFocus}
      className={className}
    />
  );
}
