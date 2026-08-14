import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
}

/** Consistent max-width/padding wrapper used by every page. */
export function PageContainer({ children }: PageContainerProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      {children}
    </main>
  );
}
