"use client";

import { FrankieAuthProvider } from "@frankie/auth/react";
import { isFrankieOneMode, supabase } from "@/lib/supabase";

const redirectTo = () => window.location.origin + window.location.pathname;

export default function Providers({ children }) {
  return (
    <FrankieAuthProvider
      client={supabase}
      locale="zh"
      redirectTo={redirectTo}
      syncProfile={isFrankieOneMode}
      syncRoles={isFrankieOneMode}
    >
      {children}
    </FrankieAuthProvider>
  );
}
