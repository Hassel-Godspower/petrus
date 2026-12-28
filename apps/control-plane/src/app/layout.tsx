import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "PETRUS Deployment & Company Studio", description: "Customer-controlled enterprise installation and company application generator" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
