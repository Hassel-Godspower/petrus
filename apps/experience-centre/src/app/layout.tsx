import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PETRUS | Enterprise Operations Experience",
  description: "Explore the PETRUS enterprise operating system for oil and gas organisations.",
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
