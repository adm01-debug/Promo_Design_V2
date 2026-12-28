import { Suspense } from "react";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./contexts/AuthContext";
import { OrganizationProvider } from "./contexts/OrganizationContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import OnlineIndicator from "@/components/OnlineIndicator";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import ModuleErrorBoundary from "@/components/ModuleErrorBoundary";
import LoadingScreen from "@/components/LoadingScreen";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { lazyWithRetry } from "@/lib/lazy-with-retry";

/** Envelopa lazy element em ModuleErrorBoundary — isolamento por feature. */
const guard = (moduleName: string, node: React.ReactNode) => (
  <ModuleErrorBoundary moduleName={moduleName}>{node}</ModuleErrorBoundary>
);

const Dashboard = lazyWithRetry(() => import("./pages/Dashboard"));
const DashboardWidgetsPage = lazyWithRetry(() => import("./pages/DashboardWidgetsPage"));
const DashboardAnalyticsPage = lazyWithRetry(
  () => import("./features/dashboard/pages/DashboardAnalyticsPage"),
);
const CatalogPage = lazyWithRetry(() => import("./features/catalog/pages/CatalogPage"));
const MockupNew = lazyWithRetry(() => import("./features/mockup/pages/MockupNew"));
const MockupDrafts = lazyWithRetry(() => import("./features/mockup/pages/MockupDrafts"));
const MockupHistory = lazyWithRetry(() => import("./features/mockup/pages/MockupHistory"));
const MockupEditor = lazyWithRetry(() => import("./features/mockup/pages/MockupEditor"));
const MockupTemplates = lazyWithRetry(() => import("./features/mockup/pages/MockupTemplates"));
const MockupCompare = lazyWithRetry(() => import("./features/mockup/pages/MockupCompare"));
const MagicUpGenerate = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpGenerate"));
const MagicUpPrompts = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpPrompts"));
const MagicUpHistory = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpHistory"));
const MagicUpFavorites = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpFavorites"));
const MagicUpStyles = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpStyles"));
const MagicUpJobs = lazyWithRetry(() => import("./features/magic-up/pages/MagicUpJobs"));
const VideoNew = lazyWithRetry(() => import("./features/video/pages/VideoNew"));
const VideoHistory = lazyWithRetry(() => import("./features/video/pages/VideoHistory"));
const VideoMoodboard = lazyWithRetry(() => import("./features/video/pages/VideoMoodboard"));
const VideoPhotodump = lazyWithRetry(() => import("./features/video/pages/VideoPhotodump"));
const VideoCinema = lazyWithRetry(() => import("./features/video/pages/VideoCinema"));
const VideoInspiration = lazyWithRetry(() => import("./features/video/pages/VideoInspiration"));
const CharacterStudio = lazyWithRetry(() => import("./features/video/pages/CharacterStudio"));
const ServiceOrder = lazyWithRetry(() => import("./features/service-orders/pages/ServiceOrder"));
const ServiceOrderList = lazyWithRetry(
  () => import("./features/service-orders/pages/ServiceOrderList"),
);
const ServiceOrderDashboard = lazyWithRetry(
  () => import("./features/service-orders/pages/ServiceOrderDashboard"),
);
const Settings = lazyWithRetry(() => import("./pages/Settings"));
// Editor page removed in favor of MockupEditor
const Auth = lazyWithRetry(() => import("./pages/Auth"));
const ResetPassword = lazyWithRetry(() => import("./pages/ResetPassword"));
const NotFound = lazyWithRetry(() => import("./pages/NotFound"));
const OrganizationPage = lazyWithRetry(
  () => import("./features/organization/pages/OrganizationPage"),
);
const ClientsPage = lazyWithRetry(() => import("./features/clients/pages/ClientsPage"));
const AuditLogPage = lazyWithRetry(() => import("./features/audit/pages/AuditLogPage"));
const IntegrationsPage = lazyWithRetry(
  () => import("./features/integrations/pages/IntegrationsPage"),
);
const AuditEventDetailPage = lazyWithRetry(
  () => import("./features/audit/pages/AuditEventDetailPage"),
);
const DamLibraryPage = lazyWithRetry(() => import("./features/dam/pages/DamLibraryPage"));
const DamCollectionsPage = lazyWithRetry(() => import("./features/dam/pages/DamCollectionsPage"));
const DamTrashPage = lazyWithRetry(() => import("./features/dam/pages/DamTrashPage"));
const ArquivadosPage = lazyWithRetry(() => import("./features/organization/pages/ArquivadosPage"));
const DamPreviewPage = lazyWithRetry(() => import("./features/dam/pages/DamPreviewPage"));
const BrandGuidelinesPage = lazyWithRetry(() => import("./features/dam/pages/BrandGuidelinesPage"));
const BrandHistoryPage = lazyWithRetry(() => import("./features/dam/pages/BrandHistoryPage"));
const BrandSharePublicPage = lazyWithRetry(
  () => import("./features/dam/pages/BrandSharePublicPage"),
);
const ArchitectureDocs = lazyWithRetry(() => import("./pages/ArchitectureDocs"));
const DesignReference = lazyWithRetry(() => import("./pages/DesignReference"));
const ClientApprovalPage = lazyWithRetry(
  () => import("./features/mockup/pages/ClientApprovalPage"),
);

// "always": sem internet a consulta falha e a tela mostra o erro, em vez de ficar parada e parecer vazia.
const queryClient = new QueryClient({
  defaultOptions: { queries: { networkMode: "always", refetchOnReconnect: true } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <OrganizationProvider>
        <ThemeProvider>
          <ConfirmProvider>
            <TooltipProvider>
              <MotionConfig
                reducedMotion="user"
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <OnlineIndicator />
                <Toaster />
                <BrowserRouter>
                  <RouteErrorBoundary>
                    <Suspense fallback={<LoadingScreen />}>
                      <Routes>
                        <Route path="/auth" element={<Auth />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route
                          path="/mockup/approve/:token"
                          element={guard("Aprovação de mockup", <ClientApprovalPage />)}
                        />
                        <Route
                          path="/brand/public/:token"
                          element={guard(
                            "Compartilhar marca",
                            <Suspense fallback={<LoadingScreen />}>
                              <BrandSharePublicPage />
                            </Suspense>,
                          )}
                        />
                        <Route
                          element={
                            <ProtectedRoute>
                              <AppLayout />
                            </ProtectedRoute>
                          }
                        >
                          <Route path="/" element={guard("Dashboard", <Dashboard />)} />
                          <Route
                            path="/dashboard/widgets"
                            element={guard("Widgets", <DashboardWidgetsPage />)}
                          />
                          <Route
                            path="/dashboard/analytics"
                            element={guard("Analytics", <DashboardAnalyticsPage />)}
                          />
                          <Route path="/mockup" element={<Navigate to="/mockup/new" replace />} />
                          <Route path="/mockup/new" element={guard("Mockup", <MockupNew />)} />
                          <Route
                            path="/mockup/drafts"
                            element={guard("Mockup", <MockupDrafts />)}
                          />
                          <Route
                            path="/mockup/templates"
                            element={guard("Templates de mockup", <MockupTemplates />)}
                          />
                          <Route
                            path="/mockup/compare"
                            element={guard("Comparador de mockups", <MockupCompare />)}
                          />
                          <Route
                            path="/mockup/history"
                            element={guard("Mockup", <MockupHistory />)}
                          />
                          <Route
                            path="/mockup/editor"
                            element={guard("Editor de mockup", <MockupEditor />)}
                          />
                          <Route
                            path="/mockup/service-order"
                            element={guard("Ordem de serviço", <ServiceOrder />)}
                          />
                          <Route
                            path="/mockup/service-orders"
                            element={guard("Ordens de serviço", <ServiceOrderList />)}
                          />
                          <Route
                            path="/mockup/service-dashboard"
                            element={guard("Dashboard OS", <ServiceOrderDashboard />)}
                          />
                          <Route path="/catalog" element={guard("Catálogo", <CatalogPage />)} />
                          <Route
                            path="/magicup"
                            element={<Navigate to="/magicup/generate" replace />}
                          />
                          <Route
                            path="/magicup/generate"
                            element={guard("Magic Up", <MagicUpGenerate />)}
                          />
                          <Route
                            path="/magicup/prompts"
                            element={guard("Magic Up", <MagicUpPrompts />)}
                          />
                          <Route
                            path="/magicup/history"
                            element={guard("Magic Up", <MagicUpHistory />)}
                          />
                          <Route
                            path="/magicup/favorites"
                            element={guard("Magic Up favoritos", <MagicUpFavorites />)}
                          />
                          <Route
                            path="/magicup/styles"
                            element={guard("Magic Up estilos", <MagicUpStyles />)}
                          />
                          <Route
                            path="/magicup/jobs"
                            element={guard("Magic Up jobs", <MagicUpJobs />)}
                          />
                          <Route path="/video" element={<Navigate to="/video/new" replace />} />
                          <Route path="/video/new" element={guard("Video Studio", <VideoNew />)} />
                          <Route
                            path="/video/moodboard"
                            element={guard("Video Moodboard", <VideoMoodboard />)}
                          />
                          <Route
                            path="/video/photodump"
                            element={guard("Video Photodump", <VideoPhotodump />)}
                          />
                          <Route
                            path="/video/gallery"
                            element={<Navigate to="/video/inspiration" replace />}
                          />
                          <Route
                            path="/video/cinema"
                            element={guard("Video Cinema", <VideoCinema />)}
                          />
                          <Route
                            path="/video/inspiration"
                            element={guard("Feed de inspiração", <VideoInspiration />)}
                          />
                          <Route
                            path="/video/characters"
                            element={guard("Character Studio", <CharacterStudio />)}
                          />
                          <Route
                            path="/video/history"
                            element={guard("Histórico de vídeo", <VideoHistory />)}
                          />
                          <Route path="/settings" element={guard("Configurações", <Settings />)} />
                          <Route
                            path="/templates"
                            element={<Navigate to="/mockup/templates" replace />}
                          />
                          <Route
                            path="/editor"
                            element={<Navigate to="/mockup/editor" replace />}
                          />
                          <Route
                            path="/organization"
                            element={guard("Organização", <OrganizationPage />)}
                          />
                          <Route
                            path="/organization/archived"
                            element={guard("Arquivados", <ArquivadosPage />)}
                          />
                          <Route path="/clients" element={guard("Clientes", <ClientsPage />)} />
                          <Route
                            path="/clients/:clientId/brand"
                            element={guard("Guia da marca", <BrandGuidelinesPage />)}
                          />
                          <Route
                            path="/clients/:clientId/brand/history"
                            element={guard("Histórico de marca", <BrandHistoryPage />)}
                          />
                          <Route path="/dam" element={guard("DAM", <DamLibraryPage />)} />
                          <Route
                            path="/dam/collections"
                            element={guard("Coleções DAM", <DamCollectionsPage />)}
                          />
                          <Route
                            path="/dam/trash"
                            element={guard("Lixeira DAM", <DamTrashPage />)}
                          />
                          <Route
                            path="/dam/preview"
                            element={guard("Preview DAM", <DamPreviewPage />)}
                          />
                          <Route
                            path="/integrations"
                            element={guard("Integrações", <IntegrationsPage />)}
                          />
                          <Route path="/audit" element={guard("Auditoria", <AuditLogPage />)} />
                          <Route
                            path="/audit/event/:eventId"
                            element={guard("Auditoria", <AuditEventDetailPage />)}
                          />
                          <Route
                            path="/docs"
                            element={guard("Documentação", <ArchitectureDocs />)}
                          />
                          <Route
                            path="/docs/padrao"
                            element={guard("Padrão visual", <DesignReference />)}
                          />
                        </Route>

                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </RouteErrorBoundary>
                </BrowserRouter>
              </MotionConfig>
            </TooltipProvider>
          </ConfirmProvider>
        </ThemeProvider>
      </OrganizationProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
