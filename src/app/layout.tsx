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

const initScript = `
(function(){
  try {
    var t = localStorage.getItem('rmc_theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var f = localStorage.getItem('rmc_font');
    if (f !== 'default' && f !== 'arial' && f !== 'times') f = 'default';
    document.documentElement.setAttribute('data-font', f);
    var s = localStorage.getItem('rmc_text_size');
    if (s !== 'small' && s !== 'medium' && s !== 'large' && s !== 'xlarge') s = 'medium';
    document.documentElement.setAttribute('data-text-size', s);
    var l = localStorage.getItem('rmc_lang');
    if (l) document.documentElement.setAttribute('lang', l);
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-font', 'default');
    document.documentElement.setAttribute('data-text-size', 'medium');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-font="default"
      data-text-size="medium"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
