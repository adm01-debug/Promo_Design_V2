import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import MiniSparkline from "@/components/MiniSparkline";
import { cn } from "@/lib/utils";

export type StatCardTone = "default" | "success" | "warning" | "destructive";
export type StatCardIcon = React.ComponentType<{ className?: string }>;

const TONE: Record<StatCardTone, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

const ICON_TONE: Record<StatCardTone, string> = {
  default: "text-primary",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

export const StatCard = ({
  label,
  value,
  icon: Icon,
  change,
  hint,
  tone = "default",
  index = 0,
  sparkData,
  onClick,
  active,
  to,
  inline,
  className,
}: {
  label: string;
  /** Nulo ou vazio mostra um tra?o, nunca zero. */
  value: React.ReactNode;
  icon?: StatCardIcon;
  hint?: React.ReactNode;
  /** Compatibilidade com o cart?o antigo do Dashboard. */
  change?: React.ReactNode;
  tone?: StatCardTone;
  index?: number;
  sparkData?: number[];
  onClick?: () => void;
  active?: boolean;
  to?: string;
  inline?: boolean;
  className?: string;
}) => {
  const empty = value === null || value === undefined || value === "";
  const shown = empty ? "\u2014" : value;
  const tip = empty ? undefined : (hint ?? change);
  const number = cn(
    "text-2xl leading-[30px] font-semibold tabular-nums",
    empty ? "text-muted-foreground" : TONE[tone],
  );

  const body = inline ? (
    <>
      <p className={number}>{shown}</p>
      <p className="text-caption text-muted-foreground truncate">{label}</p>
    </>
  ) : (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          {Icon && <Icon className={cn("mb-1 size-4 shrink-0", ICON_TONE[tone])} />}
          <p className={number}>{shown}</p>
        </div>
        {!empty && sparkData && <MiniSparkline data={sparkData} />}
      </div>
      <p className="text-caption text-muted-foreground truncate">{label}</p>
    </>
  );

  const base = cn(
    "block rounded-lg border border-border bg-card text-left",
    inline ? "px-3 py-2" : "p-4",
    (to || onClick) &&
      "cursor-pointer transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active && "border-primary bg-primary/10",
    className,
  );

  const content = (
    <>
      {inline ? (
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">{body}</div>
      ) : (
        body
      )}
      {!inline && tip && (
        <p className="mt-2 truncate text-caption text-muted-foreground">{tip}</p>
      )}
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      {to ? (
        <Link to={to} className={base}>
          {content}
        </Link>
      ) : onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-pressed={active}
          className={cn(base, "w-full")}
        >
          {content}
        </button>
      ) : (
        <div className={base}>{content}</div>
      )}
    </motion.div>
  );
};
      <div className="flex items-center gap-3">
        <div className="w-9 h-9sm:w-10 sm:h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <p className="text-xl sm:text-2xl font-semibold text-foreground font-display tabular-nums">
              {value === null ? "—" : count}
            </p>
            {value !== null && sparkData && <MiniSparkline data={sparkData} />}
          </div>
          <p className="text-caption text-muted-foreground">{label}</p>
        </div>
      </div>
      {value !== null && <p className="text-caption text-primary mt-2 font-medium">{change}</p>}
    </motion.div>
  );
};
