import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Local Monopoly",
  description: "Explore land ownership across Oregon"
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
