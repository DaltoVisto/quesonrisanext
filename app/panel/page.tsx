"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useSession } from "@/lib/useSession";
import {
  esDiaDeAtencion,
  fechaLegible,
  generarHorarios,
  horariosFuturos,
  hoyISO,
  idSlot,
  maxFechaISO,
} from "@/lib/fechas";

interface MiTurno {
  id: string;
  fecha: string;
  hora: string;
  motivo?: string;
  estado?: string;
  slotId?: string;
}

type Aviso = { texto: string; tipo: "ok" | "error" };

const COLORES_ESTADO: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  confirmado: "bg-sky-100 text-sky-700",
  atendido: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-slate-200 text-slate-600",
};

export default function PanelPage() {
  const router = useRouter();
  const { user, cargando } = useSession();

  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [motivo, setMotivo] = useState("");
  const [horariosDisponibles, setHorariosDisponibles] = useState<string[]>([]);
  const [loadingHorarios, setLoadingHorarios] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [misTurnos, setMisTurnos] = useState<MiTurno[]>([]);

  // Número de la última consulta de horarios: si el usuario cambia de fecha
  // rápido, las respuestas viejas que llegan tarde se descartan.
  const peticionHorarios = useRef(0);

  // Protección de la pantalla: sin sesión real de Firebase, a /login.
  useEffect(() => {
    if (!cargando && !user) {
      router.replace("/login");
    }
  }, [cargando, user, router]);

  // Mis turnos (solo los del usuario logueado).
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "turnos"), where("userId", "==", user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista: MiTurno[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            fecha: data.fecha,
            hora: data.hora,
            motivo: data.motivo,
            estado: data.estado,
            slotId: data.slotId,
          };
        });
        lista.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
        setMisTurnos(lista);
      },
      (err) => console.error("No se pudieron leer los turnos:", err)
    );
    return () => unsubscribe();
  }, [user]);

  // Horarios libres: se leen de la colección "slots" (solo fecha/hora),
  // así no se descargan datos personales de otros pacientes.
  const cargarHorarios = useCallback(async (fechaElegida: string) => {
    const idPeticion = ++peticionHorarios.current;
    setLoadingHorarios(true);
    const ocupados = new Set<string>();
    let fallo = false;
    try {
      const q = query(collection(db, "slots"), where("fecha", "==", fechaElegida));
      const snapshot = await getDocs(q);
      snapshot.forEach((d) => {
        const h = d.data().hora;
        if (h) ocupados.add(h);
      });
    } catch (err) {
      console.error(err);
      fallo = true;
    }

    // Llegó tarde: el usuario ya eligió otra fecha.
    if (idPeticion !== peticionHorarios.current) return;

    if (fallo) {
      setAviso({ texto: "No se pudieron cargar los horarios. Intentá de nuevo.", tipo: "error" });
    }
    const libres = horariosFuturos(
      fechaElegida,
      generarHorarios().filter((h) => !ocupados.has(h))
    );
    setHorariosDisponibles(libres);
    setLoadingHorarios(false);
  }, []);

  const handleFechaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedDate = e.target.value;
    peticionHorarios.current++; // invalida cualquier consulta anterior en curso
    setAviso(null);
    setHora("");

    if (!selectedDate) {
      setFecha("");
      setHorariosDisponibles([]);
      setLoadingHorarios(false);
      return;
    }

    if (!esDiaDeAtencion(selectedDate)) {
      setAviso({ texto: "El consultorio solo atiende los días martes y jueves.", tipo: "error" });
      setFecha("");
      setHorariosDisponibles([]);
      setLoadingHorarios(false);
      return;
    }

    setFecha(selectedDate);
    await cargarHorarios(selectedDate);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAviso(null);

    const usuario = auth.currentUser;
    if (!usuario) {
      router.replace("/login");
      return;
    }
    if (!fecha || !hora) {
      setAviso({ texto: "Elegí una fecha y un horario válidos.", tipo: "error" });
      return;
    }

    setEnviando(true);
    const slotId = idSlot(fecha, hora);
    const slotRef = doc(db, "slots", slotId);

    const avisarHorarioTomado = async () => {
      setAviso({
        texto: "Ese horario acaba de ser tomado por otra persona. Elegí otro, por favor.",
        tipo: "error",
      });
      setHora("");
      await cargarHorarios(fecha);
    };

    try {
      // Si el horario ya existe, otra persona lo tomó antes.
      if ((await getDoc(slotRef)).exists()) {
        await avisarHorarioTomado();
        return;
      }

      // Atómico: se crea el "slot" y el turno juntos. Si otro paciente toma
      // ese horario justo ahora, las reglas rechazan todo el lote.
      const turnoRef = doc(collection(db, "turnos"));
      const batch = writeBatch(db);
      batch.set(slotRef, {
        fecha,
        hora,
        userId: usuario.uid,
        turnoId: turnoRef.id,
      });
      batch.set(turnoRef, {
        nombre: usuario.displayName || "Usuario sin nombre",
        email: usuario.email || "",
        userId: usuario.uid,
        fecha,
        hora,
        motivo: motivo.trim(),
        estado: "pendiente",
        slotId,
        creadoEl: serverTimestamp(),
      });
      await batch.commit();

      setAviso({
        texto: `¡Turno reservado! Te esperamos el ${fechaLegible(fecha)} a las ${hora} hs.`,
        tipo: "ok",
      });
      setFecha("");
      setHora("");
      setMotivo("");
      setHorariosDisponibles([]);
    } catch (err: unknown) {
      console.error(err);
      const code = (err as { code?: string })?.code;
      if (code === "permission-denied") {
        // Puede ser que alguien tomó el horario en este instante o que falte permiso.
        let tomado = false;
        try {
          tomado = (await getDoc(slotRef)).exists();
        } catch {
          tomado = false;
        }
        if (tomado) {
          await avisarHorarioTomado();
        } else {
          setAviso({
            texto: "No se pudo reservar el turno por falta de permisos. Avisale al consultorio.",
            tipo: "error",
          });
        }
      } else {
        setAviso({ texto: "Hubo un problema al procesar tu reserva.", tipo: "error" });
      }
    } finally {
      setEnviando(false);
    }
  };

  // Cancelar NO borra el turno: lo marca como "cancelado" (queda el historial)
  // y libera el horario para otros pacientes.
  const cancelarTurno = async (turno: MiTurno) => {
    if (!confirm(`¿Cancelar tu turno del ${fechaLegible(turno.fecha)} a las ${turno.hora} hs?`)) return;
    setAviso(null);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "turnos", turno.id), { estado: "cancelado" });
      batch.delete(doc(db, "slots", turno.slotId || idSlot(turno.fecha, turno.hora)));
      await batch.commit();
      setAviso({ texto: "Turno cancelado.", tipo: "ok" });
      if (fecha === turno.fecha) await cargarHorarios(fecha);
    } catch (err) {
      console.error(err);
      setAviso({ texto: "No se pudo cancelar el turno.", tipo: "error" });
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

  if (cargando || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">Cargando...</div>
    );
  }

  const hoy = hoyISO();

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white px-4 sm:px-8 py-3 sm:py-4 shadow-sm flex justify-between items-center gap-3">
        <Link href="/" className="text-xl sm:text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav className="flex items-center gap-3 sm:gap-4 text-sm sm:text-base">
          <span className="hidden sm:inline font-semibold text-slate-800">Panel Paciente</span>
          <button onClick={handleLogout} className="text-red-500 font-medium hover:underline whitespace-nowrap">
            Cerrar Sesión
          </button>
        </nav>
      </header>

      <main className="flex-1 bg-white py-8 sm:py-16 px-4">
        <div className="max-w-2xl mx-auto space-y-8 sm:space-y-10">
          {aviso && (
            <div
              role="alert"
              className={`p-3 rounded-xl text-center text-sm font-medium ${
                aviso.tipo === "ok" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
              }`}
            >
              {aviso.texto}
            </div>
          )}

          <div className="bg-slate-50 p-5 sm:p-8 rounded-2xl shadow-md border border-slate-200">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">Reserva tu Turno en Línea</h2>
            <p className="text-slate-500 text-sm mb-6">
              Elegí el día y horario disponible para tu consulta odontológica.
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label htmlFor="fecha" className="block text-sm font-medium mb-1">
                    Día de atención
                  </label>
                  <input
                    id="fecha"
                    type="date"
                    min={hoy}
                    max={maxFechaISO()}
                    value={fecha}
                    onChange={handleFechaChange}
                    required
                    className="w-full min-w-0 p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                  />
                  <small className="text-xs text-slate-500 mt-1 block">Atendemos: Martes y Jueves</small>
                </div>

                <div className="min-w-0">
                  <label htmlFor="hora" className="block text-sm font-medium mb-1">
                    Horarios disponibles
                  </label>
                  <select
                    id="hora"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    disabled={!fecha || loadingHorarios || horariosDisponibles.length === 0}
                    required
                    className="w-full min-w-0 p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500 disabled:bg-slate-100"
                  >
                    {!fecha && <option value="">Elige un día primero</option>}
                    {loadingHorarios && <option value="">Cargando horarios...</option>}
                    {fecha && !loadingHorarios && horariosDisponibles.length === 0 && (
                      <option value="">No quedan turnos libres este día</option>
                    )}
                    {fecha && !loadingHorarios && horariosDisponibles.length > 0 && (
                      <>
                        <option value="" disabled>
                          Selecciona un horario
                        </option>
                        {horariosDisponibles.map((h) => (
                          <option key={h} value={h}>
                            {h} hs
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <small className="text-xs text-slate-500 mt-1 block">Horario: 09:00 a 16:00 hs</small>
                </div>
              </div>

              <div>
                <label htmlFor="motivo" className="block text-sm font-medium mb-1">
                  Motivo de la consulta (Opcional)
                </label>
                <textarea
                  id="motivo"
                  rows={3}
                  maxLength={500}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej: Dolor en una muela, limpieza anual, revisión..."
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition shadow"
              >
                {enviando ? "Reservando..." : "Confirmar Mi Turno"}
              </button>
            </form>
          </div>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">Mis turnos</h2>
            {misTurnos.length === 0 ? (
              <p className="text-slate-500 text-sm">Todavía no tenés turnos reservados.</p>
            ) : (
              <ul className="space-y-3">
                {misTurnos.map((t) => {
                  const estado = t.estado || "pendiente";
                  const puedeCancelar =
                    (estado === "pendiente" || estado === "confirmado") && t.fecha >= hoy;
                  return (
                    <li
                      key={t.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 ${
                        estado === "cancelado" ? "opacity-60" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">
                          📅 {fechaLegible(t.fecha)} - ⏰ {t.hora} hs
                        </p>
                        {t.motivo && <p className="text-sm text-slate-500 break-words">{t.motivo}</p>}
                        <span
                          className={`inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                            COLORES_ESTADO[estado] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {estado}
                        </span>
                      </div>
                      {puedeCancelar && (
                        <button
                          onClick={() => cancelarTurno(t)}
                          className="self-start sm:self-auto text-red-500 font-medium hover:underline text-sm"
                        >
                          Cancelar
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 text-sm">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
