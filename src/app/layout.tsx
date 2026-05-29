import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { DevServerStatusBanner } from "@/components/layout/dev-server-status";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { messages } from "@/shared/messages";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: messages.metadata.title,
  description: messages.metadata.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans">
        <ThemeProvider>
          <DevServerStatusBanner />
          {children}
          <Toaster
            closeButton
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  "rounded-2xl border border-border/60 bg-card/95 text-card-foreground shadow-pop backdrop-blur",
                title: "text-sm font-semibold tracking-tight",
                description: "text-sm text-muted-foreground",
                actionButton:
                  "rounded-full bg-primary text-primary-foreground",
                cancelButton: "rounded-full",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
