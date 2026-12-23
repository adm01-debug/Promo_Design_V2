import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  actionPath?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  secondaryPath?: string;
  onSecondary?: () => void;
  /** `page` para telas inteiras; `compact` para painéis e janelas. */
  size?: "page" | "compact";
}

/** Botão do estado vazio: vira link quando há caminho e botão quando há ação. */
const renderAction = (
  label?: string,
  path?: string,
  onClick?: () => void,
  variant: "default" | "outline" = "default",
) => {
  if (!label) return null;
  if (path)
    return (
      <Button asChild variant={variant}>
        <Link to={path}>{label}</Link>
      </Button>
    );
  if (onClick)
    return (
      <Button type="button" variant={variant} onClick={onClick}>
        {label}
      </Button>
    );
  return null;
};

const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionPath,
  onAction,
  secondaryLabel,
  secondaryPath,
  onSecondary,
  size = "page",
}: EmptyStateProps) => {
  const primary = renderAction(actionLabel, actionPath, onAction);
  const secondary = renderAction(secondaryLabel, secondaryPath, onSecondary, "outline");

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "flex flex-col items-center justify-center px-4 text-center",
        size === "compact" ? "py-8" : "py-16",
      )}
      role="status"
      aria-label={title}
    >
      <div className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <h3 className="max-w-full break-words font-body text-base font-semibold text-foreground">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>
      )}
      {(primary || secondary) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {primary}
          {secondary}
        </div>
      )}
    </motion.div>
  );
};

export default EmptyState;
