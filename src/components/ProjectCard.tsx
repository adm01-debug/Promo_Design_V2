import { useState } from "react";
import { motion } from "framer-motion";
import { MoreHorizontal, Clock, Eye, Star, Copy } from "lucide-react";
import { Link } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface ProjectCardProps {
  title: string;
  category: string;
  thumbnail: string;
  lastEdited: string;
  views?: number;
  index: number;
  path?: string;
}

const ProjectCard = ({
  title,
  category,
  thumbnail,
  lastEdited,
  views,
  index,
  path,
}: ProjectCardProps) => {
  const [fav, setFav] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className="group relative rounded-xl overflow-hidden bg-card border border-border hover:border-glow shadow-card hover:shadow-elevated transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-200"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

        {/* Favorite */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setFav(!fav)}
          aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          aria-pressed={fav}
          className="absolute top-2 right-2 z-10 glass p-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-[color,background-color,border-color,box-shadow,transform,opacity]"
        >
          <Star
            className={`w-4.5 h-4.5 transition-colors ${fav ? "fill-primary text-primary" : "text-foreground"}`}
          />
        </Button>

        {/* Hover Actions */}
        <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-200 translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 [@media(hover:none)]:translate-y-0">
          <span className="px-2 py-1 rounded-md bg-gradient-primary text-primary-foreground text-xs font-semibold">
            Abrir
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Mais opções"
                className="pointer-events-auto p-2 rounded-md glass text-foreground hover:bg-surface-3"
              >
                <MoreHorizontal className="w-4 h-4 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem
                onClick={() => {
                  navigator.clipboard.writeText(title);
                  toast.success("Nome copiado!");
                }}
              >
                <Copy className="w-4.5 h-4.5 " /> Copiar nome
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-1">
          {path ? (
            <Link
              to={path}
              className="font-display font-semibold text-foreground text-sm truncate pr-2 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              title={title}
            >
              {title}
            </Link>
          ) : (
            <h3
              className="font-display font-semibold text-foreground text-sm truncate pr-2"
              title={title}
            >
              {title}
            </h3>
          )}
        </div>
        <span className="text-xs text-primary uppercase tracking-wider">{category}</span>
        <div className="flex items-center gap-3 mt-3 text-muted-foreground">
          <span className="flex items-center gap-1 text-xs">
            <Clock className="w-4 h-4 shrink-0" /> {lastEdited}
          </span>
          {!!views && views > 0 && (
            <span className="flex items-center gap-1 text-xs">
              <Eye className="w-4 h-4 shrink-0" /> {views}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ProjectCard;
