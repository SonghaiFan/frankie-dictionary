import "./globals.css";
import { Inter } from "next/font/google";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Frankie Dictionary · 蓝色词典",
  manifest: "/site.webmanifest",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  description: "A dictionary for blue explanations",
};

export default function RootLayout({ children }) {
  return (
    <html>
      <body className={inter.className}><Providers>{children}</Providers></body>
    </html>
  );
}
