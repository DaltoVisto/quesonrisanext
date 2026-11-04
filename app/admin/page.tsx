"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { collection, doc, deleteDoc, onSnapshot, query, orderBy } from "firebase/firestore";

interface Turno {
  id: string;
  paciente?: string;
  nombre?: string;
  email?: string;
  motivo?: string;
  servicio?: string;
  fecha?: any;
  hora?: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionStr = localStorage.getItem("session");
    const session = sessionStr ? JSON.parse(sessionStr) : null;

    if (!session || session.role !== "admin") {
      router.push("/");
      return;
    }

    const q = query(collection(db, "turnos"), orderBy("fecha", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsData: Turno[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setTurnos(docsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const eliminarTurno = async (turnoId: string) => {
    if (!confirm("¿Estás seguro de que querés eliminar este turno?")) return;

    try {
      await deleteDoc(doc(db, "turnos", turnoId));
      alert("Turno eliminado correctamente.");
    } catch (error) {
      console.error(error);
      alert("No se pudo eliminar el turno.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem("session");
      router.replace("/");
    } catch (error) {
      console.error("No se pudo cerrar la sesión de Firebase:", error);
      alert("No se pudo cerrar la sesión. Intentá nuevamente.");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <header className="bg-white px-6 py-5 border-b border-slate-200 flex justify-between items-center">
        <Link href="#" className="text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav className="flex items-center gap-4">
          <span className="font-semibold text-slate-800">Panel administrador</span>
          <button onClick={handleLogout} className="text-red-500 font-medium hover:underline">
            Cerrar Sesión
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-blue-600 mb-2">Bienvenido al Panel de Administración</h2>
        <p className="text-slate-500 mb-8">
          Desde aquí puedes gestionar los turnos y la información de los pacientes.
        </p>

        {loading ? (
          <p className="text-slate-500">Cargando turnos...</p>
        ) : turnos.length === 0 ? (
          <p className="text-slate-500">No hay turnos agendados por el momento.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {turnos.map((turno) => {
              const fechaTexto = turno.fecha?.toDate
                ? turno.fecha.toDate().toLocaleDateString("es-AR")
                : turno.fecha || "Sin fecha";

              return (
                <div
                  key={turno.id}
                  className="bg-white border-l-4 border-blue-600 rounded-xl p-6 shadow-md hover:-translate-y-1 transition duration-200 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">
                      {turno.paciente || turno.nombre || "Paciente"}
                    </h3>
                    <p className="text-sm text-slate-600 mb-1">
                      <strong className="text-blue-600">Email:</strong> {turno.email || "No indicado"}
                    </p>
                    <p className="text-sm text-slate-600 mb-2">
                      <strong className="text-blue-600">Razón:</strong> {turno.motivo || turno.servicio || "Consulta"}
                    </p>
                    <p className="font-semibold text-slate-700 mt-2">
                      📅 {fechaTexto} - ⏰ {turno.hora || "Sin hora"} hs
                    </p>
                  </div>
                  <button
                    onClick={() => eliminarTurno(turno.id)}
                    className="mt-6 bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-xl transition text-sm self-start"
                  >
                    Eliminar turno
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="p-6 text-center text-slate-500 text-sm border-t border-slate-200">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}