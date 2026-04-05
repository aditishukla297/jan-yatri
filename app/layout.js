import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "JanYatri | Real-Time Transit Tracker",
  description: "Live vehicle tracking and ETA prediction for a smarter commute.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable} dark`}>
      <body className="bg-zinc-900 text-zinc-100 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
