"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FirebaseError } from "firebase/app";
import { signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { useSession } from "@/lib/useSession";

function getGoogleAuthErrorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    if (error.code === "auth/unauthorized-domain") {
      return "Este dominio no está autorizado en Firebase. Agregá localhost a los dominios autorizados.";
    }

    if (error.code === "auth/operation-not-allowed") {
      return "El proveedor Google no está habilitado en Firebase Authentication.";
    }

    if (error.code === "auth/network-request-failed") {
      return "No se pudo conectar con Google. Revisá tu conexión e intentá de nuevo.";
    }

    if (error.code === "auth/popup-closed-by-user") {
      return "Se cerró la ventana de Google antes de completar el acceso.";
    }

    if (error.code === "auth/popup-blocked") {
      return "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes e intentá de nuevo.";
    }

    if (error.code === "permission-denied") {
      return "No se pudo guardar tu perfil. Avisale al consultorio.";
    }
  }

  return error instanceof Error ? error.message : "No se pudo completar el acceso con Google.";
}

export default function LoginPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user, rol, cargando } = useSession();

  // Si ya hay una sesión iniciada, se va directo al panel que corresponde.
  // No se redirige mientras se está ingresando o si hubo un error al guardar
  // el perfil, para que el mensaje de error se pueda leer.
  useEffect(() => {
    if (cargando || loading || message || !user) return;
    router.replace(rol === "admin" ? "/admin" : "/panel");
  }, [cargando, loading, message, user, rol, router]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setMessage(null);

    try {
      googleProvider.setCustomParameters({ prompt: "select_account" });
      const { user } = await signInWithPopup(auth, googleProvider);
      const email = user.email?.trim();
      if (!email) {
        throw new Error("La cuenta de Google no tiene un correo electrónico disponible.");
      }

      // El perfil se identifica por UID (users/{uid}), nunca por mail.
      const perfilRef = doc(db, "users", user.uid);
      const perfilSnap = await getDoc(perfilRef);
      let rol = "paciente";

      if (perfilSnap.exists()) {
        rol = perfilSnap.data().role === "admin" ? "admin" : "paciente";
      } else {
        const name = user.displayName || email.split("@")[0];
        await setDoc(perfilRef, {
          nombre: name,
          email,
          telefono: user.phoneNumber || "",
          role: "paciente",
          creadoEl: serverTimestamp(),
        });
      }

      router.replace(rol === "admin" ? "/admin" : "/panel");
    } catch (error) {
      console.error("No se pudo completar el acceso con Google:", error);
      setMessage(getGoogleAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  // Ya tiene sesión y se lo está redirigiendo: no mostrar el botón de ingreso.
  if (cargando || (user && !loading && !message)) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">Cargando...</div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white px-4 sm:px-8 py-3 sm:py-4 shadow-sm flex justify-between items-center gap-3">
        <Link href="/" className="text-xl sm:text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav>
          <Link href="/" className="text-sm sm:text-base text-slate-500 hover:text-sky-500 font-medium">
            Volver al Inicio
          </Link>
        </nav>
      </header>

      <main className="flex-1 flex flex-col justify-center items-center py-8 sm:py-12 px-4 bg-emerald-50/50">
        <h3 className="text-xl sm:text-2xl font-bold text-sky-500 mb-6 text-center">Ingresar o crear tu cuenta</h3>

        <div className="bg-white w-full max-w-md p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-200">
          {message && (
            <div
              role="alert"
              className="p-3 rounded-xl mb-6 text-center text-sm font-medium bg-red-100 text-red-800"
            >
              {message}
            </div>
          )}

          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-600">
              Ingresá con tu cuenta de Google. Si es tu primera vez, se crea tu cuenta de paciente
              automáticamente.
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-semibold p-3.5 rounded-xl border border-slate-300 transition shadow-sm"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5Z" transform="translate(0 5)" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.2-.4-4.7H24v8.9h12.4c-.5 2.8-2.1 5.2-4.5 6.8l7.2 5.6c4.2-3.9 7-9.7 7-16.6Z" />
                <path fill="#FBBC05" d="M10.4 28.6c-.6-1.4-.9-3-.9-4.6s.3-3.2.9-4.6l-7.8-6.1A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.8-6.1Z" transform="translate(0 5)" />
                <path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.2-5.6c-2 1.3-4.6 2-8.8 2-6.4 0-11.7-4.1-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48Z" transform="translate(0 -5)" />
              </svg>
              {loading ? "Conectando con Google..." : "Continuar con Google"}
            </button>
            <p className="text-xs text-slate-500">Usaremos Google para verificar tu identidad.</p>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 text-sm">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
