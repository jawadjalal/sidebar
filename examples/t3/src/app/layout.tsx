import "~/styles/globals.css";

import { type Metadata } from "next";
import { Geist } from "next/font/google";

export const metadata: Metadata = {
  title: "Captain chat, T3 example",
  description: "The Captain sidebar in a create-t3-app project, on the Vercel AI SDK.",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The sidebar reads --captain-font, so it uses the app's font: one line of theming.
    <html lang="en" className={geist.variable} style={{ ["--captain-font" as string]: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif" }}>
      <body className={geist.className}>{children}</body>
    </html>
  );
}
