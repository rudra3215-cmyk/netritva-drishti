"use client";

import { Toaster as Sonner, toast } from "sonner";

/** Toasts: bottom right, styled to the tokens. Use toast(...) with an undo action where the action can be undone. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-[356px] items-center gap-3 border border-line-strong bg-surface-3 px-4 py-3 text-body-sm text-fg",
          title: "font-medium",
          description: "text-fg-2",
          actionButton: "ml-auto px-2 py-1 text-label text-gold-fg hover:bg-surface-3",
          cancelButton: "px-2 py-1 text-label text-fg-2 hover:bg-surface-3",
          success: "[&_[data-icon]]:text-gold",
          error: "[&_[data-icon]]:text-red-fg",
        },
      }}
    />
  );
}

export { toast };
