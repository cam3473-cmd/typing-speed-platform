"use client";

import dynamic from "next/dynamic";

// The test depends on random words and on settings saved in localStorage, so
// it renders on the client only to avoid hydration mismatches.
const TypingTest = dynamic(() => import("./TypingTest"), {
  ssr: false,
  loading: () => <div className="min-h-dvh" aria-busy="true" />,
});

export default function TypingApp() {
  return <TypingTest />;
}
