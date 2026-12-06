import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 min-h-[44px]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-sky-500 to-teal-600 text-white shadow-sm hover:from-sky-600 hover:to-teal-700 active:scale-[0.99]",
        secondary:
          "bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100",
        outline:
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-sky-300",
        ghost: "text-slate-700 hover:bg-sky-50 hover:text-sky-700",
        destructive:
          "bg-rose-600 text-white hover:bg-rose-700 shadow-sm",
        teal: "bg-teal-600 text-white hover:bg-teal-700 shadow-sm",
      },
      size: {
        default: "px-5 py-2.5",
        sm: "min-h-[36px] rounded-lg px-3 text-xs",
        lg: "min-h-[48px] rounded-xl px-7 text-base",
        icon: "h-10 w-10 min-h-[40px] p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
