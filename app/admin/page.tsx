"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { collection, doc, onSnapshot, orderBy, query, updateDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useSession } from "@/lib/useSession";
import { fechaLegible, idSlot } from "@/lib/fechas";

// "cancelado" lo pone el paciente al cancelar; el admin no lo cambia.
type Estado = "pendiente" | "confirmado" | "atendido";

interface Turno {
  id: string;
  nombre?: string;
  email?: string;
  motivo?: string;
  fecha?: string;
  hora?: string;
  estado?: string;
  slotId?: string;
}

const COLORES_ESTADO: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  confirmado: "bg-sky-100 text-sky-800",
  atendido: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-slate-200 text-slate-600",
};

export default function AdminPage() {
  const router = useRouter();
  const { user, rol, cargando } = useSession();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [loading, setLoading] = useState(true);
  const [aviso, setAviso] = useState<{ texto: string; tipo: "ok" | "error" } | null>(null);

  // Solo entra quien tiene sesión real de Firebase Y rol admin en Firestore.
  // Además, las reglas de Firestore rechazan las lecturas de cualquier otro.
  useEffect(() => {
    if (cargando) return;
    if (!user || rol !== "admin") {
      router.replace("/");
    }
  }, [cargando, user, rol, router]);

  useEffect(() => {
    if (cargando || !user || rol !== "admin") return;

    const q = query(collection(db, "turnos"), orderBy("fecha", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista: Turno[] = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Turno, "id">) }));
        lista.sort((a, b) => ((a.fecha || "") + (a.hora || "")).localeCompare((b.fecha || "") + (b.hora || "")));
        setTurnos(lista);
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setAviso({ texto: "No se pudieron cargar los turnos.", tipo: "error" });
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cargando, user, rol]);

  const cambiarEstado = async (turnoId: string, estado: Estado) => {
    setAviso(null);
    try {
      await updateDoc(doc(db, "turnos", turnoId), { estado });
    } catch (error) {
      console.error(error);
      setAviso({ texto: "No se pudo actualizar el turno.", tipo: "error" });
    }
  };

  const eliminarTurno = async (turno: Turno) => {
    if (!confirm("¿Estás seguro de que querés eliminar este turno?")) return;
    setAviso(null);

    try {
      // Se borra el turno y, si sigue activo, se libera el horario. Un turno
      // cancelado ya liberó su horario: ese slot puede ser de otro paciente.
      const batch = writeBatch(db);
      batch.delete(doc(db, "turnos", turno.id));
      if (turno.estado !== "cancelado" && (turno.slotId || (turno.fecha && turno.hora))) {
        batch.delete(doc(db, "slots", turno.slotId || idSlot(turno.fecha!, turno.hora!)));
      }
      await batch.commit();
      setAviso({ texto: "Turno eliminado correctamente.", tipo: "ok" });
    } catch (error) {
      console.error(error);
      setAviso({ texto: "No se pudo eliminar el turno.", tipo: "error" });
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/");
    } catch (error) {
      console.error("No se pudo cerrar la sesión de Firebase:", error);
      setAviso({ texto: "No se pudo cerrar la sesión. Intentá nuevamente.", tipo: "error" });
    }
  };

  if (cargando || !user || rol !== "admin") {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">Cargando...</div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <header className="bg-white px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex justify-between items-center gap-3">
        <Link href="/" className="text-xl sm:text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav className="flex items-center gap-3 sm:gap-4 text-sm sm:text-base">
          <span className="hidden sm:inline font-semibold text-slate-800">Panel administrador</span>
          <button onClick={handleLogout} className="text-red-500 font-medium hover:underline whitespace-nowrap">
            Cerrar Sesión
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-blue-600 mb-2">Bienvenido al Panel de Administración</h2>
        <p className="text-slate-500 text-sm sm:text-base mb-6 sm:mb-8">
          Desde aquí podés gestionar los turnos y la información de los pacientes.
        </p>

        {aviso && (
          <div
            role="alert"
            className={`p-3 rounded-xl mb-6 text-center text-sm font-medium ${
              aviso.tipo === "ok" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
            }`}
          >
            {aviso.texto}
          </div>
        )}

        {loading ? (
          <p className="text-slate-500">Cargando turnos...</p>
        ) : turnos.length === 0 ? (
          <p className="text-slate-500">No hay turnos agendados por el momento.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {turnos.map((turno) => {
              const estado = turno.estado || "pendiente";
              const cancelado = estado === "cancelado";
              return (
                <div
                  key={turno.id}
                  className={`bg-white border-l-4 rounded-xl p-5 sm:p-6 shadow-md flex flex-col justify-between min-w-0 ${
                    cancelado ? "border-slate-300 opacity-75" : "border-blue-600"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-lg sm:text-xl font-bold text-slate-800 break-words min-w-0">{turno.nombre || "Paciente"}</h3>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize shrink-0 ${
                          COLORES_ESTADO[estado] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {estado}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mb-1 break-all">
                      <strong className="text-blue-600">Email:</strong> {turno.email || "No indicado"}
                    </p>
                    <p className="text-sm text-slate-600 mb-2 break-words">
                      <strong className="text-blue-600">Razón:</strong> {turno.motivo || "Consulta"}
                    </p>
                    <p className="font-semibold text-slate-700 mt-2">
                      📅 {turno.fecha ? fechaLegible(turno.fecha) : "Sin fecha"} - ⏰ {turno.hora || "Sin hora"} hs
                    </p>
                    {cancelado && (
                      <p className="text-xs text-slate-500 mt-2">El paciente canceló este turno. El horario quedó libre.</p>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {estado === "pendiente" && (
                      <button
                        onClick={() => cambiarEstado(turno.id, "confirmado")}
                        className="bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2 px-4 rounded-xl transition text-sm"
                      >
                        Confirmar
                      </button>
                    )}
                    {estado !== "atendido" && !cancelado && (
                      <button
                        onClick={() => cambiarEstado(turno.id, "atendido")}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 px-4 rounded-xl transition text-sm"
                      >
                        Marcar atendido
                      </button>
                    )}
                    <button
                      onClick={() => eliminarTurno(turno)}
                      className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-xl transition text-sm"
                    >
                      Eliminar
                    </button>
                  </div>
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
