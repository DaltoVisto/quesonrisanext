"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";

export default function PanelPage() {
  const router = useRouter();
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [motivo, setMotivo] = useState("");
  const [horariosDisponibles, setHorariosDisponibles] = useState<string[]>([]);
  const [loadingHorarios, setLoadingHorarios] = useState(false);

  useEffect(() => {
    const session = localStorage.getItem("session");
    if (!session) {
      router.push("/login");
    }
  }, [router]);

  const handleFechaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedDate = e.target.value;
    if (!selectedDate) {
      setFecha("");
      setHorariosDisponibles([]);
      return;
    }

    const [yyyy, mm, dd] = selectedDate.split("-").map(Number);
    const dateObj = new Date(yyyy, mm - 1, dd);
    const dayOfWeek = dateObj.getDay(); // 2 = Martes, 4 = Jueves

    if (dayOfWeek !== 2 && dayOfWeek !== 4) {
      alert("Atención: El consultorio solo atiende los días Martes y Jueves.");
      setFecha("");
      setHorariosDisponibles([]);
      return;
    }

    setFecha(selectedDate);
    setLoadingHorarios(true);
    setHora("");

    // Cargar horarios desde Firestore
    const turnosOcupados: string[] = [];
    try {
      const q = query(
        collection(db, "turnos"),
        where("fecha", "==", selectedDate),
        where("estado", "==", "pendiente")
      );
      const snapshot = await getDocs(q);
      snapshot.forEach((doc) => {
        if (doc.data().hora) turnosOcupados.push(doc.data().hora);
      });
    } catch (err) {
      console.error(err);
    }

    // Generar turnos de 09:00 a 16:00 cada 30 min
    const slots: string[] = [];
    let h = 9, m = 0;
    while (h < 16 || (h === 16 && m === 0)) {
      const timeStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      if (!turnosOcupados.includes(timeStr)) {
        slots.push(timeStr);
      }
      m += 30;
      if (m >= 60) {
        m = 0;
        h++;
      }
    }

    setHorariosDisponibles(slots);
    setLoadingHorarios(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fecha || !hora) {
      alert("Por favor, selecciona una fecha y un horario válidos.");
      return;
    }

    const sessionStr = localStorage.getItem("session");
    if (!sessionStr) {
      router.push("/login");
      return;
    }

    const session = JSON.parse(sessionStr);

    try {
      await addDoc(collection(db, "turnos"), {
        nombre: session.name || "Usuario sin nombre",
        email: session.email || "sin_correo@correo.com",
        userId: session.id || "",
        fecha,
        hora,
        motivo: motivo.trim(),
        estado: "pendiente",
        creadoEl: new Date(),
      });

      alert("¡Turno reservado con éxito!");
      setFecha("");
      setHora("");
      setMotivo("");
      setHorariosDisponibles([]);
    } catch (err) {
      console.error(err);
      alert("Hubo un problema al procesar tu reserva.");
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

  const hoy = new Date().toISOString().split("T")[0];

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white px-8 py-4 shadow-sm flex justify-between items-center">
        <Link href="#" className="text-2xl font-bold text-sky-500">
          Qué Sonrisa ✨
        </Link>
        <nav className="flex items-center gap-4">
          <span className="font-semibold text-slate-800">Panel Paciente</span>
          <button onClick={handleLogout} className="text-red-500 font-medium hover:underline">
            Cerrar Sesión
          </button>
        </nav>
      </header>

      <main className="flex-1 bg-white py-16 px-4">
        <div className="max-w-2xl mx-auto bg-slate-50 p-8 rounded-2xl shadow-md border border-slate-200">
          <h2 className="text-2xl font-bold text-slate-900 mb-1">Reserva tu Turno en Línea</h2>
          <p className="text-slate-500 text-sm mb-6">Elegí el día y horario disponible para tu consulta odontológica.</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Día de atención</label>
                <input
                  type="date"
                  min={hoy}
                  max="2026-12-31"
                  value={fecha}
                  onChange={handleFechaChange}
                  required
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500"
                />
                <small className="text-xs text-slate-500 mt-1 block">Atendemos: Martes y Jueves</small>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Horarios disponibles</label>
                <select
                  value={hora}
                  onChange={(e) => setHora(e.target.value)}
                  disabled={!fecha || loadingHorarios || horariosDisponibles.length === 0}
                  required
                  className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500 disabled:bg-slate-100"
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
              <label className="block text-sm font-medium mb-1">Motivo de la consulta (Opcional)</label>
              <textarea
                rows={3}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ej: Dolor en una muela, limpieza anual, revisión..."
                className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3.5 rounded-xl transition shadow"
            >
              Confirmar Mi Turno
            </button>
          </form>
        </div>
      </main>

      <footer className="bg-slate-900 text-white text-center p-6 text-sm">
        <p>© 2026 Qué Sonrisa - Consultorio Odontológico. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}