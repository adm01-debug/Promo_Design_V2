import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  variant?: "largo" | "leitura" | "estudio";
  className?: string;
  children: ReactNode;
}

const VARIANTES = {
  largo: "w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6",
  leitura: "w-full max-w-4xl mx-auto p-4 md:p-6 space-y-6",
  estudio: "flex h-[calc(100dvh-var(--app-topbar))] flex-col overflow-hidden",
};

const PageContainer = ({ variant = "largo", className, children }: PageContainerProps) => (
  <div className={cn(VARIANTES[variant], className)}>{children}</div>
);

export default PageContainer;
