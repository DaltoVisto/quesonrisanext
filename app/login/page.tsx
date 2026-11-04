"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FirebaseError } from "firebase/app";
import { signInWithPopup } from "firebase/auth";
import { collection, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";

type AccountTab = "login" | "register";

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
  }

  return error instanceof Error ? error.message : "No se pudo completar el acceso con Google.";
}

export default function LoginPage() {
  const [tab, setTab] = useState<AccountTab>("login");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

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

      const usersQuery = query(collection(db, "users"), where("email", "==", email));
      const usersSnapshot = await getDocs(usersQuery);
      const name = user.displayName || email.split("@")[0];
      let session = {
        id: user.uid,
        name,
        email,
        role: "paciente",
      };

      if (usersSnapshot.empty) {
        await setDoc(doc(db, "users", user.uid), {
          nombre: name,
          email,
          telefono: user.phoneNumber || "",
          role: session.role,
          creadoEl: new Date(),
        });
      } else {
        const existingUser = usersSnapshot.docs[0];
        const profile = existingUser.data();
        session = {
          id: existingUser.id,
          name: profile.nombre || name,
          email,
          role: profile.role || "paciente",
        };
      }

      localStorage.setItem("session", JSON.stringify(session));
      router.replace(session.role === "admin" ? "/admin" : "/panel");
    } catch (error) {
      console.error("No se pudo completar el acceso con Google:", error);
      setMessage({ text: getGoogleAuthErrorMessage(error), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white px-8 py-4 shadow-sm flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav>
          <Link href="/" className="text-slate-500 hover:text-sky-500 font-medium">
            Volver al Inicio
          </Link>
        </nav>
      </header>

      <main className="flex-1 flex flex-col justify-center items-center py-12 px-4 bg-emerald-50/50">
        <h3 className="text-2xl font-bold text-sky-500 mb-6">Iniciar Sesión / Registrarse</h3>

        <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-lg border border-slate-200">
          <div className="flex border-b-2 border-slate-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setMessage(null);
              }}
              className={`flex-1 py-3 text-center font-semibold text-base transition-colors ${
                tab === "login" ? "text-sky-500 border-b-2 border-sky-500 -mb-[2px]" : "text-slate-400"
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setMessage(null);
              }}
              className={`flex-1 py-3 text-center font-semibold text-base transition-colors ${
                tab === "register" ? "text-sky-500 border-b-2 border-sky-500 -mb-[2px]" : "text-slate-400"
              }`}
            >
              Registrarse
            </button>
          </div>

          {message && (
            <div
              role="alert"
              className={`p-3 rounded-xl mb-6 text-center text-sm font-medium ${
                message.type === "success" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-600">
              {tab === "login"
                ? "Ingresá de forma segura con tu cuenta de Google."
                : "Elegí tu cuenta de Google para crear tu cuenta de paciente."}
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-semibold p-3.5 rounded-xl border border-slate-300 transition shadow-sm"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5Z" transform="translate(0 5)" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.2-.4-4.7H24v8.9h12.4c-.5 2.8-2.1 5.2-4.5 6.8l7.2 5.6c4.2-3.9 7-9.7 7-16.6Z" />
                <path fill="#FBBC05" d="M10.4 28.6c-.6-1.4-.9-3-.9-4.6s.3-3.2.9-4.6l-7.8-6.1A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.8-6.1Z" transform="translate(0 5)" />
                <path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.2-5.6c-2 1.3-4.6 2-8.8 2-6.4 0-11.7-4.1-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48Z" transform="translate(0 -5)" />
              </svg>
              {loading
                ? "Conectando con Google..."
                : tab === "login"
                  ? "Continuar con Google"
                  : "Registrarme con Google"}
            </button>
            <p className="text-xs text-slate-500">
              {tab === "login"
                ? "Usaremos Google para verificar tu identidad."
                : "Se creará tu cuenta con el nombre y correo de tu perfil de Google."}
            </p>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 text-sm">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
