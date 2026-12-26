import architectureMd from "../../ARCHITECTURE.md?raw";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { BookOpen } from "lucide-react";
import { PageHeader, PageTitle } from "../components/PageHeader";
import PageContainer from "../components/PageContainer";

const ArchitectureDocs = () => (
  <PageContainer variant="leitura">
    <PageHeader
      className="mb-2"
      icon={BookOpen}
      title={<PageTitle>Documentação</PageTitle>}
      description="Arquitetura técnica, fluxo de dados e contratos de integração."
    />

    <p className="text-body">
      <Link to="/docs/padrao" className="text-primary underline-offset-4 hover:underline">
        Ver o padrão visual
      </Link>
    </p>

    <article className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-display prose-headings:tracking-tight prose-headings:font-semibold prose-h2:text-lg prose-h3:text-base prose-a:text-primary prose-code:text-primary prose-code:before:content-none prose-code:after:content-none prose-p:max-w-prose prose-li:max-w-prose prose-pre:bg-muted prose-pre:border">
      <ReactMarkdown components={{ h1: () => null }}>{architectureMd}</ReactMarkdown>
    </article>
  </PageContainer>
);

export default ArchitectureDocs;
