import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beile",
  description: "Agendamento para profissionais de beleza e bem-estar.",
  icons: { icon: "/beile-logo.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === "development" && <script dangerouslySetInnerHTML={{ __html: "if(location.hash.includes('figmacapture=')){const s=document.createElement('script');s.src='https://mcp.figma.com/mcp/html-to-design/capture.js';s.async=true;document.head.appendChild(s)}" }} />}
      </body>
    </html>
  );
}
