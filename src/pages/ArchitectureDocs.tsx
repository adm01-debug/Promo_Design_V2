import architectureMd from "../../ARCHITECTURE.md?raw";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { BookOpen, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { PageTitle } from "../components/PageHeader";
import PageContainer from "../components/PageContainer";

const ArchitectureDocs = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-[calc(100dvh-var(--app-topbar))] bg-background">
      <header className="h-16 border-b flex items-center px-6 gap-4 shrink-0">
        <Button variant="ghost" size="icon" aria-label="Voltar" onClick={() => navigate(-1)}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" />
<PageTitle>
            Arquitetura do Sistema
          </PageTitle>
        </div>
      </header>

      <ScrollArea className="flex-1">
        <PageContainer variant="leitura">
          <article className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-primary prose-code:text-primary prose-pre:bg-muted prose-pre:border">
            <ReactMarkdown>{architectureMd}</ReactMarkdown>
          </article>
        </PageContainer>
      </ScrollArea>
    </div>
  );
};

export default ArchitectureDocs;
