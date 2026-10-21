"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";

export default function LoginPage() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  // Campos Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Campos Registro
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const q = query(collection(db, "users"), where("email", "==", loginEmail.trim()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const docUsuario = querySnapshot.docs[0];
        const usuario = docUsuario.data();

        if (usuario.password === loginPassword) {
          localStorage.setItem(
            "session",
            JSON.stringify({
              id: docUsuario.id,
              name: usuario.nombre,
              email: usuario.email,
              role: usuario.role || "paciente",
            })
          );

          setMessage({ text: "¡Ingreso exitoso! Redirigiendo...", type: "success" });

          setTimeout(() => {
            if (usuario.role === "admin") {
              router.push("/admin");
            } else {
              router.push("/panel");
            }
          }, 1200);
        } else {
          setMessage({ text: "Contraseña incorrecta. Intentalo de nuevo.", type: "error" });
        }
      } else {
        setMessage({ text: "El correo electrónico no está registrado.", type: "error" });
      }
    } catch (error) {
      console.error(error);
      setMessage({ text: "Hubo un problema al conectar con el servidor.", type: "error" });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword.length < 6) {
      setMessage({ text: "La contraseña debe tener al menos 6 caracteres.", type: "error" });
      return;
    }

    try {
      const q = query(collection(db, "users"), where("email", "==", regEmail.trim()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        setMessage({ text: "Este correo ya está registrado.", type: "error" });
        return;
      }

      await addDoc(collection(db, "users"), {
        nombre: regName.trim(),
        email: regEmail.trim(),
        telefono: regPhone.trim(),
        password: regPassword,
        role: "paciente",
        creadoEl: new Date(),
      });

      setMessage({ text: "¡Cuenta creada con éxito! Ya podés ingresar.", type: "success" });
      setTimeout(() => setTab("login"), 1500);
    } catch (error) {
      console.error(error);
      setMessage({ text: "No se pudo completar el registro.", type: "error" });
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
              onClick={() => setTab("login")}
              className={`flex-1 py-3 text-center font-semibold text-base transition-colors ${
                tab === "login" ? "text-sky-500 border-b-2 border-sky-500 -mb-[2px]" : "text-slate-400"
              }`}
            >
              Ingresar
            </button>
            <button
              onClick={() => setTab("register")}
              className={`flex-1 py-3 text-center font-semibold text-base transition-colors ${
                tab === "register" ? "text-sky-500 border-b-2 border-sky-500 -mb-[2px]" : "text-slate-400"
              }`}
            >
              Registrarse
            </button>
          </div>

          {message && (
            <div
              className={`p-3 rounded-xl mb-6 text-center text-sm font-medium ${
                message.type === "success" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
              }`}
            >
              {message.text}
            </div>
          )}

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="ejemplo@correo.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold p-3.5 rounded-xl transition shadow-md"
              >
                Iniciar Sesión
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Juan Pérez"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="juan@correo.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Teléfono / Celular</label>
                <input
                  type="tel"
                  required
                  placeholder="11 2345 6789"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  placeholder="Mínimo 6 caracteres"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold p-3.5 rounded-xl transition shadow-md"
              >
                Crear Cuenta
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 text-sm">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}