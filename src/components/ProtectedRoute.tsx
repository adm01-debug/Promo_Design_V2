import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import LoadingScreen from "./LoadingScreen";
import { Navigate, useLocation } from "react-router-dom";
import { ErrorLogger } from "@/lib/error-logger";
import { Button } from "@/components/ui/button";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, isMfaStrong, aalResolved } = useAuth();
  const location = useLocation();
  const [isTimedOut, setIsTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        setIsTimedOut(true);
        ErrorLogger.warn("Auth loading timed out in ProtectedRoute", { path: location.pathname });
      }
    }, 5000); // 5s timeout for auth loading
    return () => clearTimeout(timer);
  }, [loading, location.pathname]);

  if (loading && !isTimedOut) return <LoadingScreen fullScreen />;

  if (!user && !loading) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (isTimedOut && !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
        <h2 className="text-section font-semibold mb-2">Erro de Autenticação</h2>
        <p className="text-muted-foreground mb-4">
          Não foi possível verificar sua sessão. Por favor, tente novamente.
        </p>
        <Button onClick={() => window.location.reload()}>Recarregar página</Button>
      </div>
    );
  }

  // If user has verified factors but session is only AAL1, force MFA verification.
  // Só decide depois de ler o nível real do JWT; antes disso o redirect
  // mandava para /auth e o Auth devolvia de volta, em loop.
  if (user && !aalResolved) return <LoadingScreen fullScreen />;
  const hasVerifiedFactors = user?.factors?.some((f) => f.status === "verified");
  if (hasVerifiedFactors && !isMfaStrong && user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
