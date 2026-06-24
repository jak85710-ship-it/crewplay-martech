import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}

const variants = {
  primary:
    "bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 shadow-sm",
  secondary:
    "border border-card-border bg-card text-foreground hover:bg-brand-50 disabled:opacity-50",
  ghost:
    "text-muted hover:bg-brand-50 hover:text-foreground disabled:opacity-50",
  danger:
    "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 disabled:opacity-50",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
