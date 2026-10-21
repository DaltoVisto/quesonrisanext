import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./global.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Qué Sonrisa - Consultorio Odontológico",
  description: "Cuidamos de tu salud bucal con tecnología avanzada.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={`${poppins.className} bg-slate-50 text-slate-900 min-h-screen flex flex-col`}>
        {children}
      </body>
    </html>
  );
}