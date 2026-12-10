import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tic-Tac-Toe | Premium Tic-Tac-Toe",
  description:
    "Challenge friends online or test your strategy against AI in Tic-Tac-Toe, a premium Tic-Tac-Toe experience.",
  applicationName: "Tic-Tac-Toe",
  keywords: [
    "Tic-Tac-Toe",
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

