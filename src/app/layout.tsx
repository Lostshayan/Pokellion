import type { Metadata } from "next";
import { Pixelify_Sans, Silkscreen } from "next/font/google";
import "./globals.css";

const pixelify = Pixelify_Sans({
  subsets: ["latin"],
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
      className={`${pixelify.variable} ${silkscreen.variable} h-full antialiased`}
    >
      <body className="px-text min-h-full flex flex-col">{children}</body>
    </html>
  );
}
