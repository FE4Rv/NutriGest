import { TextareaHTMLAttributes, useLayoutEffect, useRef } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; minRows?: number };

export default function AutoTextarea({ value, minRows = 1, className, ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    };
    fit();
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      className={className ? `auto-textarea ${className}` : "auto-textarea"}
      {...rest}
    />
  );
}
