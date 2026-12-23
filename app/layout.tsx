import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#121212",
  width: "device-width",
  height: "device-height",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "Abhiram Boini | Data Scientist & AI Engineer",
  description:
    "Portfolio of Abhiram Boini, a Data Science & AI engineer building production ML systems (MLOps, LLM agents, computer vision) and doing quantitative finance research.",
  keywords: [
    "Abhiram Boini",
    "Machine Learning Engineer",
    "Data Scientist",
    "Quantitative Finance",
    "MLOps",
    "LangGraph",
    "Deep Learning",
    "IIIT Naya Raipur",
    "IIT BHU",
    "Statistical Arbitrage",
    "Options Pricing",
  ],
  authors: [{ name: "Abhiram Boini", url: "https://github.com/Abhi241-bot" }],
  creator: "Abhiram Boini",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://abhiramboini.vercel.app",
    title: "Abhiram Boini | Data Scientist & AI Engineer",
    description: "Production ML systems, LLM agents and quantitative finance research by Abhiram Boini.",
    siteName: "Abhiram Boini Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Abhiram Boini | Data Scientist & AI Engineer",
    description: "Production ML systems, LLM agents and quantitative finance research.",
  },
  robots: { index: true, follow: true },
  other: { google: "notranslate" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" translate="no">
      <head>
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%23121212%22/><text x=%2250%22 y=%2268%22 font-size=%2256%22 text-anchor=%22middle%22 fill=%22%23a8a8a8%22 font-family=%22serif%22>AB</text></svg>"
        />
        {/* Font Awesome: paper-plane / check icons on the send button (as on the original). */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
