import type { Metadata } from "next";
import NavBar from "@/components/ui/NavBar";
import ClearDataButton from "./ClearDataButton";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué guarda MovieAsUFeel en tu navegador, qué envía a otros servicios y cómo borrarlo.",
};

// Keep in step with the keys written in src/lib/client
const STORED = [
  { key: "movieasufeel_profile", what: "Tu perfil: usuario de Letterboxd o favoritas elegidas, géneros que te gustan y películas vistas de tu diario. Sirve para no pedírtelo en cada visita." },
  { key: "movieasufeel_watchlist", what: "Las películas que guardas en Mi lista." },
  { key: "movieasufeel_letterboxd_watchlist", what: "Una copia de tu watchlist pública de Letterboxd, con tu usuario." },
  { key: "movieasufeel_seen", what: "Las películas que marcas con «Ya la vi»." },
  { key: "movieasufeel_region", what: "El país que eliges para ver en qué plataformas está cada película." },
];

const SESSION = [
  { key: "movieasufeel_onboarding", what: "Lo que llevas elegido: paso, perfil, favoritas, estados de ánimo y texto." },
  { key: "movieasufeel_results", what: "Tus últimos resultados y la búsqueda que los generó, incluido el texto." },
];

function KeyList({ items }: { items: typeof STORED }) {
  return (
    <dl className="mt-3 space-y-3">
      {items.map(({ key, what }) => (
        <div key={key}>
          <dt className="break-all font-mono text-sm text-pantalla">{key}</dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-4xl text-pantalla">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-humo">{children}</div>
    </section>
  );
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-pantalla underline underline-offset-4">{children}</a>
);

export default function PrivacyPage() {
  return (
    <main className="px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
      <NavBar />
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display mt-10 text-pantalla sm:mt-14" style={{ fontSize: "clamp(52px, 7vw, 96px)" }}>Privacidad</h1>
        <p className="mt-5 text-[15px] leading-relaxed text-humo">
          MovieAsUFeel no tiene cuentas ni base de datos de usuarios, y no usa cookies propias ni herramientas de analítica. Lo que guarda se queda en tu navegador, pero para recomendarte películas tiene que consultar otros servicios.
        </p>

        <Section title="En tu navegador">
          <p>Se conserva entre visitas, hasta que lo borres (localStorage):</p>
          <KeyList items={STORED} />
          <p>Se borra al cerrar la pestaña (sessionStorage):</p>
          <KeyList items={SESSION} />
        </Section>

        <Section title="Qué pasa por nuestro servidor">
          <p>
            Al buscar, tu navegador envía a nuestro servidor tu perfil, los estados de ánimo, el texto y los identificadores de las películas vistas y de tu lista. Se usan para calcular la respuesta y no se guardan en ninguna base de datos.
          </p>
          <p>
            Para ir más rápido, el servidor recuerda en memoria durante alrededor de una hora el texto ya interpretado y las watchlists leídas, y guarda durante alrededor de un día las respuestas de TMDB, que incluyen lo que se buscó pero no quién lo buscó. Los registros de errores pueden incluir el usuario consultado, y el proveedor de alojamiento puede registrar las direcciones visitadas y tu IP.
          </p>
        </Section>

        <Section title="Qué reciben otros servicios">
          <p>
            <Out href="https://letterboxd.com/legal/privacy-policy/">Letterboxd</Out>: nuestro servidor pide tu diario y tu watchlist públicos con tu nombre de usuario. Nunca te pedimos la contraseña.
          </p>
          <p>
            <Out href="https://www.themoviedb.org/privacy-policy">TMDB</Out>: nuestro servidor consulta películas, géneros, temas y personas, incluido lo que escribes en el buscador y lo que se extrae de tu texto. No le enviamos tu usuario. Los pósters se cargan directamente desde TMDB, así que ve tu IP.
          </p>
          <p>
            Gemini, de <Out href="https://policies.google.com/privacy">Google</Out>, y <Out href="https://openrouter.ai/privacy">OpenRouter</Out>: si escribes en «¿Algo más concreto?», el texto se envía a uno de ellos, o a ambos si el primero falla, para interpretarlo. OpenRouter lo pasa a la empresa que ofrece el modelo. No les enviamos tu usuario ni tu perfil, pero no escribas datos personales. Si lo dejas vacío, no reciben nada.
          </p>
          <p>
            <Out href="https://policies.google.com/privacy">YouTube</Out>: solo si reproduces un tráiler, que se carga desde youtube-nocookie.com.
          </p>
          <p>Cada servicio trata esos datos según su propia política.</p>
        </Section>

        <Section title="Los enlaces de resultados">
          <p>
            La dirección de la página de resultados contiene tu usuario de Letterboxd (o tus favoritas), los estados de ánimo y el texto que escribiste. Quien reciba el enlace puede verlo todo, y también queda en el historial de tu navegador.
          </p>
        </Section>

        <Section title="Cómo borrarlo">
          <p>
            «Olvidar mi perfil», en el paso de los estados de ánimo, borra tu perfil, la copia de tu watchlist y la búsqueda en curso, y conserva las películas que guardaste. Este botón lo borra todo en este navegador, sin tocar datos de otras webs:
          </p>
          <ClearDataButton />
          <p>No borra tu historial, los enlaces que hayas compartido ni lo que ya hayan recibido otros servicios.</p>
        </Section>
      </div>
    </main>
  );
}
