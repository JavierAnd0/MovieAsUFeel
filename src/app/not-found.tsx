import type { Metadata } from "next";
import Link from "next/link";
import MessagePage from "@/components/ui/MessagePage";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <MessagePage title="Aquí no ponen nada" body="Esta página no existe o ha cambiado de sitio.">
      <Link href="/" className="btn btn-primary">Volver al inicio</Link>
    </MessagePage>
  );
}
