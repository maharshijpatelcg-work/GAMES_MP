import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "GridZero | Premium Tic-Tac-Toe",
  description:
    "Challenge friends online or test your strategy against AI in GridZero, a premium Tic-Tac-Toe experience.",
  applicationName: "GridZero",
  keywords: [
    "GridZero",
    "Tic Tac Toe",
    "Online Multiplayer",
    "Strategy Game",
    "AI Tic Tac Toe",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
