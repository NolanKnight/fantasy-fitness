import { useAuth } from "@workos-inc/authkit-react";
import { ConvexProviderWithAuth } from "convex/react";
import type { ReactNode } from "react";
import { convex } from "../lib/convex";

function useAuthFromWorkOS() {
  const { isLoading, user, getAccessToken } = useAuth();

  // console.log("WorkOS state", {
  //   isLoading,
  //   hasUser: !!user,
  // });

  return {
    isLoading,
    isAuthenticated: Boolean(user),
    fetchAccessToken: async ({
      forceRefreshToken,
    }: {
      forceRefreshToken: boolean;
    }) => {
      // console.log("fetchAccessToken", { forceRefreshToken });

      const token = await getAccessToken({
        forceRefresh: forceRefreshToken,
      });

      // console.log("hasToken", !!token);
      
      if (token) {
        const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
        // console.log(JSON.stringify(payload, null, 2));
      
        // console.log("JWT payload", {
        //   iss: payload.iss,
        //   aud: payload.aud,
        //   sub: payload.sub,
        //   exp: payload.exp,
        // });
      }

      return token ?? null;
    },
  };
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithAuth client={convex} useAuth={useAuthFromWorkOS}>
      {children}
    </ConvexProviderWithAuth>
  );
}
