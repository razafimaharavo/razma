import "@fontsource-variable/manrope";
import "@fontsource-variable/noto-sans-arabic";
import "../style.css";
import { languages } from "../../content";
export const generateStaticParams = () => languages.map((lang) => ({ lang }));
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return (
    <html
      lang={lang}
      dir={lang === "ar-AE" ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" href="/icon.png" />
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/init.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
