import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";
const variants = cva("sj-button", { variants: { variant: { primary: "sj-button-primary", secondary: "sj-button-secondary", outline: "sj-button-outline", destructive: "sj-button-destructive", ghost: "sj-button-ghost" }, size: { sm: "sj-button-sm", md: "sj-button-md", lg: "sj-button-lg", icon: "sj-button-icon" } }, defaultVariants: { variant: "primary", size: "md" } });
export function Button({ className, variant, size, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof variants>) { return <button className={cn(variants({ variant, size }), className)} {...props} />; }
