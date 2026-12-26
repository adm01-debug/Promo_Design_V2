import { WifiOff, Clock } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useSupabaseLatency } from "@/hooks/use-supabase-latency";

const OnlineIndicator = () => {
  const { online } = useOnlineStatus();
  const { latencyMs, degraded } = useSupabaseLatency(online);
  const show = !online || degraded;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className={`fixed inset-x-0 bottom-4 z-toast mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-lg px-4 py-2 shadow-elevated text-xs text-center flex items-center justify-center gap-2 border ${
            online
              ? "bg-warning/15 text-warning border-warning/40"
              : "bg-destructive text-destructive-foreground border-destructive"
          }`}
        >
          {online ? (
            <>
              <Clock className="w-4.5 h-4.5" />
              Conexão lenta com o servidor ({latencyMs}ms) — salvamentos podem demorar
            </>
          ) : (
            <>
              <WifiOff className="w-4.5 h-4.5" />
              Você está offline — navegação continua, mas alterações não serão salvas
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnlineIndicator;
