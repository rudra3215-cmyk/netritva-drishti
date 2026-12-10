import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Surface-2, hairline, 36px; focus adds a soft red ring and a stronger border. */
const field = cn(
  "w-full rounded-input border border-line bg-surface-2 px-3 text-body-sm text-fg shadow-highlight placeholder:text-fg-3",
  "transition-[border-color,box-shadow] duration-[var(--dur-1)] ease-[var(--ease-out)]",
  "hover:border-line-strong focus-visible:border-line-strong focus-visible:shadow-[0_0_0_3px_var(--red-soft)] focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:opacity-45",
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, "h-11 md:h-9", className)} {...p} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, "min-h-24 py-2 leading-relaxed", className)} {...p} />
));
Textarea.displayName = "Textarea";

/** A native select (keyboard and screen readers just work) dressed as the inputs, with our chevron. */
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }>(
  ({ className, wrapperClassName, children, ...p }, ref) => (
    <span className={cn("relative inline-flex w-full", wrapperClassName)}>
      <select ref={ref} className={cn(field, "h-11 appearance-none pr-9 md:h-9", className)} {...p}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 stroke-[1.75] text-fg-2" />
    </span>
  ),
);
Select.displayName = "Select";

export function Label({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-label text-fg-3", className)} {...p} />;
}
