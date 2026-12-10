import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-input text-body-sm font-semibold transition-[background-color,border-color,transform] duration-[var(--dur-1)] ease-[var(--ease-out)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-red text-cream shadow-highlight hover:brightness-110",
        outline: "border border-line bg-surface-2 hover:border-line-strong hover:bg-surface-3",
        ghost: "text-fg-2 hover:bg-surface-3 hover:text-fg",
        gold: "border border-gold/40 bg-gold-soft text-gold-fg hover:bg-gold/25",
        subtle: "bg-surface-2 hover:bg-surface-3",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-label",
        lg: "h-12 px-6 text-body",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";
export { buttonVariants };
