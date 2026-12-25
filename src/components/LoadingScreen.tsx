import { motion } from "framer-motion";
import { Layers } from "lucide-react";

const LoadingScreen = ({ fullScreen = false }: { fullScreen?: boolean }) => (
  <div
    className={`flex flex-col items-center justify-center gap-5 ${
      fullScreen ? "min-h-screen" : "min-h-[60vh]"
    }`}
    role="status"
    aria-label="Carregando conteúdo"
  >
    {/* Animated logo */}
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
      className="relative"
    >
      <div className="w-14 h-14 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
        <Layers className="w-8 h-8 text-primary-foreground" />
      </div>
    </motion.div>

    {/* Progress bar */}
    <div className="w-40 h-1 bg-muted rounded-full overflow-hidden">
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: "100%" }}
        transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
        className="h-full w-1/2 bg-gradient-primary rounded-full"
      />
    </div>

    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
      className="text-sm text-muted-foreground font-mono"
    >
      Carregando...
    </motion.p>
  </div>
);

export default LoadingScreen;
