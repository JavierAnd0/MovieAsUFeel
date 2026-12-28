import NavBar from "./NavBar";

/** A full page with one message, for errors and missing pages. */
export default function MessagePage({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col px-4 pt-4 sm:px-6 sm:pt-6">
      <NavBar />
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center py-12 text-center">
        <h1 className="font-display text-6xl text-pantalla">{title}</h1>
        <p className="mb-8 mt-4 text-[15px] leading-relaxed text-humo">{body}</p>
        <div className="flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </main>
  );
}
