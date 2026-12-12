import type { ReactNode } from "react";

import { DocsShell } from "@/views/docs/docs-shell";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return <DocsShell>{children}</DocsShell>;
}
