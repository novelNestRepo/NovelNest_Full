import type { Metadata } from "next";
import { Amiri, Inter, Young_Serif } from "next/font/google";
import "./globals.css";
import "./nest.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import AppLayout from "@/components/layout/AppLayout";
import QueryProvider from "@/lib/providers/QueryProvider";
import NextTopLoader from 'nextjs-toploader';
import ChatBot from "@/components/custom/ChatBot";
import { Analytics } from "@vercel/analytics/react";

const display = Young_Serif({
  weight: "400",
  variable: "--nn-display",
  subsets: ["latin"],
});

const arabic = Amiri({
  weight: ["400", "700"],
  variable: "--nn-arabic",
  subsets: ["arabic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NovelNest",
  description: "Free books in Arabic and English, and good company to read them with.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${arabic.variable} ${inter.variable} antialiased`}
      >
        <NextTopLoader color="hsl(var(--primary))" showSpinner={false} />
        <QueryProvider>
          <TooltipProvider>
            <AppLayout>
              {children}
              <Analytics />
            </AppLayout>
            <Toaster />
            <ChatBot />
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
