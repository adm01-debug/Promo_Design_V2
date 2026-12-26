import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const sizeClass = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
} as const;

export type SpinnerSize = keyof typeof sizeClass;

interface SpinnerProps {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}

export function Spinner({ size = "sm", label, className }: SpinnerProps) {
  const icon = <Loader2 className={cn(sizeClass[size], "shrink-0 animate-spin", className)} />;
  if (!label) {
    return <span aria-hidden="true">{icon}</span>;
  }
  return (
    <span role="status" className="inline-flex items-center gap-2">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}

export default Spinner;
