"use client";

import { useEffect, useState } from "react";
import { clearAppData } from "@/lib/client/session";

const DONE_HASH = "#borrado";

export default function ClearDataButton() {
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.location.hash !== DONE_HASH) return;
    setDone(true);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  function clear() {
    clearAppData();
    // Reload so the copies held in memory go too; the hash brings the notice back
    window.location.hash = DONE_HASH;
    window.location.reload();
  }

  return (
    <div className="mt-5">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="w-full text-pantalla">
            Se borrarán también tus películas guardadas y las que marcaste como vistas. No se puede deshacer.
          </p>
          <button onClick={clear} className="btn btn-primary">Sí, borrar todo</button>
          <button onClick={() => setConfirming(false)} className="btn btn-ghost">Cancelar</button>
        </div>
      ) : (
        <button onClick={() => { setConfirming(true); setDone(false); }} className="btn btn-ghost">
          Borrar mis datos de este navegador
        </button>
      )}
      <p role="status" className="mt-3 text-laton">{done && "Listo, ya no queda nada guardado en este navegador."}</p>
    </div>
  );
}
