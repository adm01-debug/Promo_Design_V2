import { useState } from "react";
import {
  Palette,
  Sun,
  Moon,
  Info,
  Bug,
  Trash2,
  Download,
  ChevronDown,
  ChevronUp,
  Activity,
  Shield,
  QrCode,
  Smartphone,
  FlaskConical,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTheme } from "@/components/ThemeProvider";
import { ErrorLogger, type LogEntry } from "@/lib/error-logger";
import { usePollingMetrics } from "@/hooks/use-visibility-polling";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";
import { useMfa } from "@/hooks/use-mfa";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageTitle } from "../components/PageHeader";

const levelColor: Record<string, string> = {
  debug: "bg-muted text-muted-foreground",
  info: "bg-primary/10 text-primary",
  warn: "bg-warning/10 text-warning",
  error: "bg-destructive/10 text-destructive",
  fatal: "bg-destructive text-destructive-foreground",
};

function DiagnosticsPanel() {
  const [entries, setEntries] = useState<ReadonlyArray<LogEntry>>(() =>
    ErrorLogger.getRecentErrors(),
  );
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);

  const refresh = () => setEntries(ErrorLogger.getRecentErrors());

  const clear = () => {
    ErrorLogger.clear();
    refresh();
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `error-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <ConfirmDialog
        open={confirmarLimpeza}
        onOpenChange={setConfirmarLimpeza}
        title={`Limpar ${entries.length} ${entries.length === 1 ? "registro" : "registros"} de diagnóstico?`}
        confirmLabel="Limpar"
        variant="destructive"
        onConfirm={() => {
          setConfirmarLimpeza(false);
          clear();
        }}
      />
      <section className="bg-card rounded-xl border border-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Bug className="w-4 h-4 text-primary" />
            <h2 className="text-section font-semibold text-foreground">Diagnóstico</h2>
            <Badge variant="secondary" className="text-xs">
              {entries.length}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                ErrorLogger.error("Erro de teste manual", new Error("fake-error-diagnostico"), {
                  source: "DiagnosticsPanel",
                });
                refresh();
              }}
              className="text-xs text-warning"
            >
              <FlaskConical className="w-4 h-4" aria-hidden="true" /> Testar
            </Button>
            <Button variant="ghost" size="sm" onClick={refresh} className="text-xs">
              Atualizar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={exportJson}
              disabled={entries.length === 0}
              className="text-xs"
            >
              <Download className="w-4 h-4 " /> JSON
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmarLimpeza(true)}
              disabled={entries.length === 0}
              className="text-xs text-destructive"
            >
              <Trash2 className="w-4 h-4 " /> Limpar
            </Button>
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            Nenhum erro capturado — tudo funcionando.
          </p>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {[...entries].reverse().map((e, i) => {
              const key = `${e.timestamp}-${i}`;
              const isOpen = expanded === key;
              return (
                <Button
                  key={key}
                  variant="outline"
                  onClick={() => setExpanded(isOpen ? null : key)}
                  aria-expanded={isOpen}
                  className="h-auto w-full justify-start p-3 text-left font-normal"
                >
                  <div className="flex items-center gap-2">
                    <Badge className={`text-caption uppercase ${levelColor[e.level] ?? ""}`}>
                      {e.level}
                    </Badge>
                    <span className="text-xs text-foreground truncate w-0 flex-1">{e.message}</span>
                    <span className="text-caption text-muted-foreground whitespace-nowrap">
                      {new Date(e.timestamp).toLocaleTimeString("pt-BR")}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  {isOpen && (
                    <div className="mt-2 space-y-1 text-caption text-muted-foreground">
                      <p>
                        <strong className="text-foreground">URL:</strong> {e.url}
                      </p>
                      {e.context && (
                        <p>
                          <strong className="text-foreground">Contexto:</strong>{" "}
                          {JSON.stringify(e.context)}
                        </p>
                      )}
                      {e.stack && (
                        <pre className="mt-1 p-2 rounded bg-muted text-caption overflow-x-auto whitespace-pre-wrap break-all">
                          {e.stack}
                        </pre>
                      )}
                    </div>
                  )}
                </Button>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
const stateLabels: Record<string, { label: string; color: string }> = {
  active: { label: "Ativo", color: "bg-success/10 text-success" },
  blurred: { label: "Lento", color: "bg-warning/10 text-warning" },
  hidden: { label: "Pausado", color: "bg-muted text-muted-foreground" },
  disabled: { label: "Desativado", color: "bg-muted text-muted-foreground" },
};

/** AAL1 = senha apenas; AAL2 = senha + segundo fator. */
function aalLabel(aal: string): string {
  const chave = aal.replace(/^aal/i, "").toLowerCase();
  if (chave === "2") return "Reforçado (senha e código)";
  if (chave === "1") return "Básico (somente senha)";
  return aal;
}

function PollingMetricsPanel() {
  const metrics = usePollingMetrics();

  return (
    <section className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-4 h-4 text-primary" />
        <h2 className="text-section font-semibold text-foreground">
          Atualização automática e limites
        </h2>
        <Badge variant="secondary" className="text-xs">
          {metrics.length} canais
        </Badge>
      </div>

      {metrics.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          Nenhum polling ativo — faça login para ativar.
        </p>
      ) : (
        <div className="space-y-3">
          {metrics.map((m) => {
            const st = stateLabels[m.state] ?? stateLabels.disabled;
            return (
              <div key={m.label} className="rounded-lg border border-border bg-background p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">{m.label}</span>
                  <Badge className={`text-caption uppercase ${st.color}`}>{st.label}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="block text-caption uppercase tracking-wide">Requisições</span>
                    <span className="text-sm font-semibold text-foreground">{m.requestCount}</span>
                  </div>
                  <div>
                    <span className="block text-caption uppercase tracking-wide">Intervalo</span>
                    <span className="text-sm font-semibold text-foreground">
                      {m.currentIntervalMs > 0
                        ? `${(m.currentIntervalMs / 1000).toFixed(0)}s`
                        : "—"}
                    </span>
                    <span className="text-caption">
                      {" "}
                      / base {(m.baseIntervalMs / 1000).toFixed(0)}s
                    </span>
                  </div>
                  <div>
                    <span className="block text-caption uppercase tracking-wide">Último poll</span>
                    <span className="text-sm font-semibold text-foreground">
                      {m.lastPollAt ? new Date(m.lastPollAt).toLocaleTimeString("pt-BR") : "—"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function MfaEnrollmentPanel({ isMfaStrong }: { isMfaStrong: boolean }) {
  const {
    enrollment,
    pendingFactorId,
    enroll,
    verify,
    unenroll,
    resetEnrollment,
    hasVerifiedFactor,
  } = useMfa();
  const [code, setCode] = useState("");

  const factorId = enrollment?.factorId ?? pendingFactorId;

  return (
    <div className="mt-3 space-y-3">
      {factorId && !isMfaStrong && (
        <div className="rounded-lg border border-border bg-background/50 p-3 space-y-2">
          {enrollment && (
            <>
              <p className="text-xs text-muted-foreground">
                Escaneie o QR code com Google Authenticator, Authy ou 1Password e digite o código de
                6 dígitos.
              </p>
              <img
                src={enrollment.qrCode}
                alt="QR code para configurar o autenticador"
                className="h-40 w-40 rounded-md border border-border bg-white p-1"
              />
              <p className="text-caption leading-[18px] text-muted-foreground">
                Não consegue escanear? Use a chave:{" "}
                <span className="font-mono break-all text-foreground">{enrollment.secret}</span>
              </p>
            </>
          )}
          {!enrollment && (
            <p className="text-xs text-muted-foreground">
              Você já tem 2FA configurado nesta conta. Informe o código do autenticador para elevar
              esta sessão a AAL2.
            </p>
          )}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Label htmlFor="mfa-code" className="text-xs">
                Código de 6 dígitos
              </Label>
              <Input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="h-9 font-mono tracking-widest"
              />
            </div>
            <Button
              size="xs"

              disabled={code.length !== 6 || verify.isPending}
              onClick={() => {
                if (!factorId) return;
                verify.mutate({ factorId, code }, { onSuccess: () => setCode("") });
              }}
            >
              Verificar
            </Button>
            {enrollment && (
              <Button
                size="xs"
                variant="ghost"

                onClick={() => {
                  setCode("");
                  resetEnrollment();
                }}
              >
                Cancelar
              </Button>
            )}
          </div>
        </div>
      )}

      {!isMfaStrong && !factorId && (
        <Button
          size="xs"
          className="gap-2"
          disabled={enroll.isPending}
          onClick={() => enroll.mutate()}
        >
          <QrCode className="w-4.5 h-4.5" />
          Configurar 2FA
        </Button>
      )}

      {isMfaStrong && hasVerifiedFactor && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="xs"
              variant="outline"
              className="gap-2 text-destructive"
              disabled={unenroll.isPending}
            >
              <Shield className="w-4.5 h-4.5" />
              Desativar 2FA
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Desativar autenticação de dois fatores?</AlertDialogTitle>
              <AlertDialogDescription>
                Sua conta volta a depender apenas da senha. Se a organização exigir MFA para o seu
                papel, você perde a permissão de gravar em ativos, brand guidelines e ordens de
                serviço até reativar.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => unenroll.mutate()}>
                Desativar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

const Settings = () => {
  const { isMfaStrong, aal } = useAuth();
  const { can } = useOrganizations();
  const podeVerDiagnostico = can(["owner", "admin"]);
  const { theme, setTheme } = useTheme();

  return (
    <div className="bg-background">
      <div className="sticky top-14 md:top-0 z-sticky bg-card/80 backdrop-blur-xl border-b border-border px-6 py-4">
        <PageTitle>Configurações</PageTitle>
        <p className="text-xs text-muted-foreground">Preferências do Promo Design</p>
      </div>

      <div className="max-w-2xl mx-auto p-6 space-y-6">
        <section className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-2 mb-4">
            <Palette className="w-4 h-4 text-primary" />
            <h2 className="text-section font-semibold text-foreground">Aparência</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground">Tema</p>
              <p className="text-xs text-muted-foreground">Alterne entre tema claro e escuro</p>
            </div>
            <ToggleGroup
              type="single"
              aria-label="Tema"
              value={theme}
              onValueChange={(v) => {
                if (v === "light" || v === "dark") setTheme(v);
              }}
            >
              <ToggleGroupItem value="light" aria-label="Tema claro" className="gap-2 px-3">
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                Claro
              </ToggleGroupItem>
              <ToggleGroupItem value="dark" aria-label="Tema escuro" className="gap-2 px-3">
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                Escuro
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </section>
        <section className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-primary" />
            <h2 className="text-section font-semibold text-foreground">Segurança</h2>
          </div>
          <div className="space-y-4">
            <div
              className={`flex items-start gap-4 p-3 rounded-lg border ${isMfaStrong ? "bg-success/5 border-success/20" : "bg-primary/5 border-primary/10"}`}
            >
              <div
                className={`p-2 rounded-full ${isMfaStrong ? "bg-success/10" : "bg-primary/10"}`}
              >
                <Smartphone
                  className={`w-4 h-4 ${isMfaStrong ? "text-success" : "text-primary"}`}
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider">
                    Autenticação de Dois Fatores (2FA)
                  </h3>
                  <Badge
                    variant={isMfaStrong ? "success" : "outline"}
                    className={`text-caption ${isMfaStrong ? "" : "text-muted-foreground border-dashed"}`}
                  >
                    {isMfaStrong ? "Ativado" : "Recomendado"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isMfaStrong
                    ? "Sua conta está protegida com autenticação de múltiplos fatores (AAL2)."
                    : "Adicione uma camada extra de segurança à sua conta usando um aplicativo de autenticação (Google Authenticator, Authy, etc.)."}
                </p>
                <MfaEnrollmentPanel isMfaStrong={isMfaStrong} />
                {!isMfaStrong && (
                  <p className="text-caption text-muted-foreground mt-2 italic">
                    Nível de segurança atual: <span className="font-medium">{aalLabel(aal)}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-border bg-background/50">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-2">
                Política de Senha
              </h3>
              <ul className="text-caption leading-[18px] text-muted-foreground space-y-2 list-disc pl-4">
                <li>Mínimo de 10 caracteres (obrigatório).</li>
                <li>Verificação contra senhas vazadas (HIBP) ativada.</li>
                <li>Recomendamos o uso de caracteres especiais e números.</li>
              </ul>
            </div>
          </div>
        </section>

        {podeVerDiagnostico && <PollingMetricsPanel />}

        {podeVerDiagnostico && <DiagnosticsPanel />}

        <section className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-4 h-4 text-primary" />
            <h2 className="text-section font-semibold text-foreground">Sobre</h2>
          </div>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Promo Design</strong> — Plataforma de criação de
              mockups e ordens de serviço para produtos promocionais.
            </p>
            <p className="text-xs">Versão 1.0.0</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
