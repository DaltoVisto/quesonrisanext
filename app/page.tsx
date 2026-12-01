import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white px-4 sm:px-8 py-3 sm:py-4 sticky top-0 z-50 shadow-sm flex justify-between items-center gap-3">
        <Link href="/" className="text-xl sm:text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav>
          <Link
            href="/login"
            className="bg-sky-500 hover:bg-sky-600 text-white text-sm sm:text-base font-medium px-4 sm:px-6 py-2 sm:py-2.5 rounded-full transition shadow whitespace-nowrap"
          >
            Iniciar Sesión
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="bg-gradient-to-br from-sky-100 to-white py-12 sm:py-20 px-4 sm:px-8 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            Tu sonrisa, nuestra prioridad
          </h1>
          <p className="text-base sm:text-xl text-slate-500 max-w-2xl mx-auto mb-8">
            Cuidamos de tu salud bucal con tecnología avanzada y profesionales apasionados. Volvé a sonreír con total confianza.
          </p>
          <Link
            href="/login"
            className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-6 sm:px-8 py-3 rounded-full transition shadow-lg inline-block"
          >
            Agendar una Cita
          </Link>
        </section>

        <section className="py-12 sm:py-20 px-4 sm:px-8 max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12 relative after:content-[''] after:w-12 after:h-1 after:bg-sky-500 after:absolute after:-bottom-3 after:left-1/2 after:-translate-x-1/2 after:rounded">
            Nuestros Servicios
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="bg-white p-6 sm:p-10 rounded-2xl shadow-md text-center hover:-translate-y-1 transition duration-200">
              <div className="text-4xl mb-4">🦷</div>
              <h3 className="text-xl font-semibold mb-2">Odontología General</h3>
              <p className="text-slate-500 text-sm">
                Revisiones periódicas, limpiezas profundas y tratamiento de caries para mantener tu boca sana.
              </p>
            </div>

            <div className="bg-white p-6 sm:p-10 rounded-2xl shadow-md text-center hover:-translate-y-1 transition duration-200">
              <div className="text-4xl mb-4">✨</div>
              <h3 className="text-xl font-semibold mb-2">Estética & Blanqueamiento</h3>
              <p className="text-slate-500 text-sm">
                Diseño de sonrisa y blanqueamientos avanzados para lucir unos dientes radiantes.
              </p>
            </div>

            <div className="bg-white p-6 sm:p-10 rounded-2xl shadow-md text-center hover:-translate-y-1 transition duration-200">
              <div className="text-4xl mb-4">😬</div>
              <h3 className="text-xl font-semibold mb-2">Ortodoncia</h3>
              <p className="text-slate-500 text-sm">
                Alineación dental mediante brackets tradicional o invisible adaptada a vos.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 sm:p-8 text-sm mt-auto">
        <p>Contacto: +5491158185945</p>
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
