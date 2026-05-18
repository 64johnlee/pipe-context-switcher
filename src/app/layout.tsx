import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Context Switcher | screenpipe",
  description: "Save and restore your work context when switching tasks",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
