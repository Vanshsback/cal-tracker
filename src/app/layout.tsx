import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const sfPro = localFont({
  src: [
    {
      path: "../../public/fonts/SF-Pro-Display-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/SF-Pro-Display-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/SF-Pro-Display-Semibold.otf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/SF-Pro-Display-Bold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-inter", // mapped to --font-inter to inject SF-Pro where Inter was
  display: "swap",
});

export const metadata: Metadata = {
  title: "CalTrack — Calorie & Wellness Tracker",
  description: "Track your calories, water intake, and exercise with AI-powered food parsing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <body
        className={`${sfPro.variable} font-sans antialiased text-slate-800 bg-gradient-app`}
      >
        {children}
      </body>
    </html>
  );
}
