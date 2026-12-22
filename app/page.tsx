"use client";

import dynamic from "next/dynamic";

// The page is a WebGL scene driven by window/document APIs, so it renders client-side only.
const Portfolio = dynamic(() => import("@/components/portfolio/Portfolio"), { ssr: false });

export default function Home() {
  return <Portfolio />;
}
