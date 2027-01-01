import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const face = Schibsted_Grotesk({ subsets: ["latin"], variable: "--face", display: "swap" });

// Vercel gives the site's own address; set SITE_URL on other hosts
const site = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

export const metadata: Metadata = {
  ...(site && { metadataBase: new URL(site), openGraph: { title: "House 25 × 45", description: "Walk through every room of a modern house in 3D.", images: ["/share.jpg"], type: "website" } }),
  title: "House 25 × 45: walk through every room",
  description: "Scroll to walk through a modern 25 × 45 ft house, from the street to every room and up to the roof terrace.",
};
export const viewport: Viewport = { themeColor: "#1d1b22", colorScheme: "dark" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={face.variable} data-scroll-behavior="auto"><body suppressHydrationWarning>{children}</body></html>;
}
