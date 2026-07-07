import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SG/MY Infrastructure Catalog",
  description: "Public reference catalogue of well-known Singapore & Malaysia infrastructure.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
