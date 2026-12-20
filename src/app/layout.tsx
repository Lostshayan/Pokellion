import type { Metadata } from "next";
import { Silkscreen, VT323 } from "next/font/google";
import "./globals.css";

const vt323 = VT323({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pixelify",
  display: "swap",
});

const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PokéKrillion — 16-Bit Pokémon Route Trivia",
  description:
    "The Pokémon edition of Krillion! Name rare, obscure Pokémon to travel further down the route across Daily Route, Endless, and Qwilfish Party modes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${vt323.variable} ${silkscreen.variable} h-full antialiased`}
    >
      <body className="px-text min-h-full flex flex-col">{children}</body>
    </html>
  );
}
