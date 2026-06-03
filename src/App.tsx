import { AuthKitProvider, useAuth } from "@workos-inc/authkit-react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthGate } from "./components/AuthGate";
import { CompetitionPage } from "./pages/CompetitionPage";
import { GroupPage } from "./pages/GroupPage";
import { HomePage } from "./pages/HomePage";
import { ConvexProviderWithAuthKit } from "@convex-dev/workos";
import { ConvexReactClient } from "convex/react";

const workosClientId = import.meta.env.VITE_WORKOS_CLIENT_ID;
const redirectUri =
  import.meta.env.VITE_WORKOS_REDIRECT_URI || window.location.origin;

export default function App() {
  const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
  
  if (!workosClientId) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-lg rounded-2xl border border-amber-800 bg-amber-950/40 p-6 text-center">
          <h1 className="text-xl font-semibold text-amber-100">
            Configuration required
          </h1>
          <p className="mt-2 text-sm text-amber-200/80">
            Copy <code className="font-mono">.env.example</code> to{" "}
            <code className="font-mono">.env.local</code>, run{" "}
            <code className="font-mono">npx convex dev</code>, and add your
            WorkOS client ID.
          </p>
        </div>
      </div>
    );
  }

  return (
    <AuthKitProvider clientId={workosClientId} redirectUri={redirectUri}>
      <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}>
        <BrowserRouter>
          <AuthGate>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/groups/:groupId" element={<GroupPage />} />
              <Route
                path="/groups/:groupId/competitions/:competitionId"
                element={<CompetitionPage />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthGate>
        </BrowserRouter>
      </ConvexProviderWithAuthKit>
    </AuthKitProvider>
  );
}
