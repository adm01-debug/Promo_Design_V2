import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const PageTitle = ({ children, className }: { children: ReactNode; className?: string }) => (
  <h1
    className={cn(
      "text-title-sm md:text-title font-display font-semibold text-foreground",
      className,
    )}
  >
    {children}
  </h1>
);

export const PageTitleEstudio = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <h1 className={cn("text-title-sm font-display font-semibold text-foreground", className)}>
    {children}
  </h1>
);

interface PageHeaderProps {
  title: ReactNode;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  variant?: "pagina" | "estudio";
  className?: string;
}

export const PageHeader = ({
  title,
  description,
  icon: Icon,
  actions,
  variant = "pagina",
  className,
}: PageHeaderProps) => {
  if (variant === "estudio") {
    return (
      <div
        className={cn(
          "flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-1 md:px-6",
          className,
        )}
      >
        {title}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    );
  }
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div>
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-5 w-5 text-primary" aria-hidden="true" />}
          {title}
        </div>
        {description && <p className="text-body text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};

export default PageHeader;
