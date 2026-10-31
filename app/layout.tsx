import "./globals.css";
import { THEME_SCRIPT } from "../lib/theme";

export const metadata = {
  title: "Spendwise",
  description: "Plan your budget. Track your spending.",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          id="spendwise-theme"
          dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
