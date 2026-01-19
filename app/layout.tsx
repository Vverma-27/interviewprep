import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "InterviewPrepMate — Reinventing Interview Prep",
  description:
    "Practice real MBA interviews with an AI panel trained on IIM-style transcripts. Personalized questions, feedback, and structured mock interviews.",
  keywords: [
    "MBA interview",
    "IIM interview",
    "mock interview",
    "interview prep",
    "CAT interview",
    "IIM Ahmedabad",
    "IIM Bangalore",
    "IIM Calcutta",
  ],
  metadataBase: new URL("https://app.interviewprepmate.in"),
  openGraph: {
    title: "InterviewPrepMate — AI MBA Interview Simulator",
    description:
      "Prepare for MBA interviews with AI-driven mock sessions crafted from real transcripts.",
    url: "https://interviewprepmate.in",
    siteName: "InterviewPrepMate",
    images: [
      {
        url: "/interviewpreplogo.png",
        width: 1200,
        height: 630,
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "InterviewPrepMate — Reinventing Interview Prep",
    description:
      "AI-driven MBA interview practice — experience real IIM-style interviews.",
    images: ["/interviewpreplogo.png"],
  },
  icons: {
    icon: "/interviewpreplogo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
