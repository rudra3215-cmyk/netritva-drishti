import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Primary (red fill), secondary (surface-2, hairline), ghost, and gold for approve.
 * 36px tall, 44px on phones. Press scales to 0.98 over 120ms. While loading,
 * the label stays in place (so the width holds) and a small spinner sits over it.
 */
export const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-input font-medium",
    "text-body-sm transition-[transform,background-color,border-color,color,box-shadow] duration-[var(--dur-1)] ease-[var(--ease-out)]",
    "motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
  ],
  {
    variants: {
      variant: {
        primary: "bg-red text-cream shadow-highlight hover:brightness-110",
        secondary: "border border-line bg-surface-2 text-fg shadow-highlight hover:border-line-strong hover:bg-surface-3",
        ghost: "text-fg-2 hover:bg-surface-3 hover:text-fg",
        gold: "bg-gold text-[var(--on-gold)] shadow-highlight hover:brightness-105",
      },
      size: {
        default: "h-11 px-4 md:h-9",
        sm: "h-9 px-3 text-label md:h-8",
        lg: "h-12 px-6 text-body",
        icon: "size-11 md:size-9",
      },
    },
    defaultVariants: { variant: "secondary", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={asChild ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
            {loading && (
              <span className="absolute inset-0 grid place-items-center" aria-hidden>
                <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              </span>
            )}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
