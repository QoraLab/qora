import type { Metadata, Viewport } from "next";
import { Chakra_Petch, My_Soul, Onest } from "next/font/google";
import type { ReactNode } from "react";

import { AppShell } from "@/components/app/app-shell";

import { Providers } from "./providers";
import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin"], display: "swap" });
const chakra = Chakra_Petch({ variable: "--font-chakra-petch", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const mySoul = My_Soul({ variable: "--font-my-soul", subsets: ["latin"], weight: "400", display: "swap" });

export const metadata: Metadata = {
  title: "Qora App — quantum-resistant vaults on BNB Chain",
  description: "Create a Qora vault, deposit BEP-20 tokens and withdraw with a one-time hash-based signature.",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${onest.variable} ${chakra.variable} ${mySoul.variable}`}>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
