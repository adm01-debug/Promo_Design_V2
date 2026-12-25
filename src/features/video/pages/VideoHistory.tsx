import { motion } from "framer-motion";
import { Video, Clock, Download, Eye, Play, TrendingUp, Film, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useVideos } from "../hooks/use-videos";
import { downloadUrl } from "@/lib/utils";
import { resolveVideoUrl } from "../lib/video-url";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { SearchField } from "@/components/SearchField";
import { CHART_COLORS } from "@/lib/chart-colors";
import { StatCard } from "@/components/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const VideoHistory = () => {
  const [search, setSearch] = useState("");
  const [aExcluir, setAExcluir] = useState<string | null>(null);
  const { videos, isLoading, isError, refetch, deleteVideo } = useVideos({ search });

  // videos.video_url pode ser um caminho no bucket privado: resolve sob demanda
  // em vez de a cada render, porque a assinatura é uma chamada de rede.
  const openVideo = async (videoUrl: string | null) => {
    const url = await resolveVideoUrl(videoUrl);
    if (url) window.open(url, "_blank");
  };

  const downloadVideo = async (videoUrl: string | null, filename: string) => {
    const url = await resolveVideoUrl(videoUrl);
    if (url) downloadUrl(url, filename);
  };

  const stats = {
    total: videos.length,
    byFormat: videos.reduce(
      (acc, v) => {
        acc[v.aspect_ratio] = (acc[v.aspect_ratio] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    ),
  };

  const pieData = Object.entries(stats.byFormat).map(([name, value]) => ({ name, value }));

  const videoExcluir = videos.find((v) => v.id === aExcluir);

  return (
    <div className="p-6 max-w-6xl">
      <ConfirmDialog
        open={!!aExcluir}
        onOpenChange={(aberto) => {
          if (!aberto) setAExcluir(null);
        }}
        title={videoExcluir ? `Excluir o vídeo "${videoExcluir.name}"?` : "Excluir o vídeo?"}
        description="Não dá para desfazer."
        confirmLabel="Excluir"
        variant="destructive"
        loading={deleteVideo.isPending}
        onConfirm={() => {
          if (aExcluir) deleteVideo.mutate(aExcluir, { onSuccess: () => setAExcluir(null) });
        }}
      />
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-title-sm font-semibold text-foreground md:text-title md:font-semibold mb-1">
          Histórico de Vídeos
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          Vídeos publicitários gerados anteriormente
        </p>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <StatCard
            index={0}
            value={isLoading ? <Skeleton className="h-8 w-12" /> : stats.total}
            label="Total de Vídeos"
            className="flex flex-col justify-center"
          />
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-section font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-primary" /> Atividade
            </h3>
            <div className="h-[80px] flex items-end gap-1">
              {/* Simple dummy bar chart for activity since we don't have daily counts yet */}
              {[30, 45, 25, 60, 40, 55, 35].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 bg-primary/20 rounded-t-sm hover:bg-primary/40 transition-colors"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-section font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-2">
              <Film className="w-4.5 h-4.5 text-primary" /> Por Formato
            </h3>
            <div className="h-[80px]">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={20}
                      outerRadius={35}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-caption text-muted-foreground">
                  Sem dados
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mb-6">
          <SearchField
            value={search}
            onValueChange={(v) => setSearch(v)}
            label="Buscar"
            placeholder="Buscar vídeos..."
            className="flex-1"
          />
        </div>

        {isLoading ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            role="status"
            aria-busy="true"
          >
            <span className="sr-only">Carregando</span>
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
            <Skeleton key={i} className="aspect-video rounded-lg" />
          </div>
        ) : isError ? (
          <ErrorState
            size="page"
            title="Não foi possível carregar os vídeos"
            onRetry={() => void refetch()}
          />
        ) : videos.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-border">
            {search ? (
              <EmptyState
                icon={Video}
                title="Nenhum vídeo com essa busca"
                actionLabel="Limpar filtros"
                onAction={() => setSearch("")}
              />
            ) : (
              <EmptyState
                icon={Video}
                title="Nenhum vídeo gerado"
                description="Os vídeos publicitários que você criar aparecem aqui."
                actionLabel="Criar vídeo"
                actionPath="/video/new"
              />
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {videos.map((video, i: number) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group relative rounded-xl border border-border bg-card overflow-hidden transition-[color,background-color,border-color,box-shadow,transform,opacity] shadow-card hover:border-primary/40 hover:shadow-elevated"
              >
                <div className="aspect-video bg-surface-2 relative flex items-center justify-center overflow-hidden">
                  <button
                    type="button"
                    onClick={() => void openVideo(video.video_url)}
                    aria-label={`Abrir ${video.name}`}
                    className="absolute inset-0 z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  />
                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <Play className="w-10 h-10 text-muted-foreground" />
                  )}
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:bg-black/10 [@media(hover:none)]:opacity-100">
                    <Button
                      variant="secondary"
                      size="xs"
                      className="pointer-events-auto gap-1"
                      onClick={() => void openVideo(video.video_url)}
                    >
                      <Eye className="w-4 h-4 shrink-0" /> Ver
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="pointer-events-auto gap-1"
                      onClick={() => void downloadVideo(video.video_url, `${video.name}.mp4`)}
                    >
                      <Download className="w-4 h-4 shrink-0" /> Baixar
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setAExcluir(video.id)}
                    aria-label={`Apagar ${video.name}`}
                    className="absolute top-2 right-2 z-10 rounded-lg bg-black/20 p-2 text-white opacity-0 transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:bg-destructive group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:bg-black/60 [@media(hover:none)]:opacity-100"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </Button>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-foreground line-clamp-2">
                    <button
                      type="button"
                      onClick={() => void openVideo(video.video_url)}
                      title={video.name}
                      className="text-left after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                      {video.name}
                    </button>
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                    <span className="bg-surface-2 px-2 .5 rounded border border-border">
                      {video.aspect_ratio}
                    </span>
                    <span className="text-caption">·</span>
                    <span className="flex items-center gap-1 text-caption">
                      <Clock className="w-4 h-4 shrink-0" />{" "}
                      {format(new Date(video.created_at), "dd MMM yyyy", { locale: ptBR })}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default VideoHistory;
