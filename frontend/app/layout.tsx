import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { SWRProvider } from "./swr-provider";
import { Navbar } from "@/components/Navbar";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const outfit = Outfit({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  ),
  title: "VaultCast | Stellar AMM Protocol",
  description: "A decentralized liquidity & swap protocol built on the Stellar Blockchain using Soroban Smart Contracts. Instant VCT ↔ XLM swaps and liquidity provision.",
  openGraph: {
    title: "VaultCast",
    description: "Secure liquidity and token swaps on Stellar Testnet",
    url: "https://vaultcast.vercel.app",
    siteName: "VaultCast",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "VaultCast",
    description: "Secure liquidity and token swaps on Stellar Testnet",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={outfit.className}>
        <ErrorBoundary>
          <SWRProvider>
            <Navbar />
            {children}
          </SWRProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
