import type { Metadata } from "next";

// The URL carries a username and whatever the person wrote
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
