import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, ArrowLeft, Search, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/use-page-title";

const suggestions = [
  { label: "Dashboard", path: "/", icon: Home },
  { label: "Novo Mockup", path: "/mockup/new", icon: Layers },
  { label: "Magic Up", path: "/magicup/generate", icon: Search },
];

const NotFound = () => {
  usePageTitle("Página não encontrada");
  const location = useLocation();

  // 404 tracking would go to an analytics/error service in production.

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        {/* Animated 404 number */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6"
        >
          <span className="text-4xl font-display font-semibold text-gradient-primary leading-10 select-none">
            404
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-display font-semibold text-foreground mb-2"
        >
          Página não encontrada
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-muted-foreground mb"
        >
          A rota{" "}
          <code className="font-mono text-primary text-sm bg-muted px-2 py-0.5 rounded">
            {location.pathname}
          </code>{" "}
          não existe.
        </motion.p>

        {/* Suggestions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6"
        >
          {suggestions.map((s, i) => (
            <Link key={s.path} to={s.path}>
              <Button
                variant={i === 0 ? "default" : "outline"}
                className={
                  i === 0
                    ? "gap-2"
                    : "gap-2 border-border hover:border-primary/40 hover:bg-muted transition-[color,background-color,border-color,box-shadow,transform,opacity]"
                }
              >
                <s.icon className={i === 0 ? "w-4 h-4" : "w-4 h-4 text-primary"} />
                {s.label}
              </Button>
            </Link>
          ))}
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
            Voltar ao início
          </Link>
        </motion.div>
      </motion.div>
    </main>
  );
};

export default NotFound;
