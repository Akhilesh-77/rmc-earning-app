import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RMC Earning App — Real Movie Company",
    template: "%s | RMC Earning App",
  },
  description:
    "Connect brands & users with real earning opportunities. Watch • Earn • Enjoy.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "https://ik.imagekit.io/zwh8qb9f7/rmc%20round%20logo.png",
    apple: "https://ik.imagekit.io/zwh8qb9f7/rmc%20round%20logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#171B27" },
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
  ],
};

const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('rmc_theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
