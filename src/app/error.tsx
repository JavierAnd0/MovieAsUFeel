"use client";

import { useEffect } from "react";
import Link from "next/link";
import MessagePage from "@/components/ui/MessagePage";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <MessagePage title="Se cortó la película" body="Algo falló al mostrar esta página. Vuelve a intentarlo.">
      <button onClick={reset} className="btn btn-primary">Reintentar</button>
      <Link href="/" className="btn btn-ghost">Volver al inicio</Link>
    </MessagePage>
  );
}
