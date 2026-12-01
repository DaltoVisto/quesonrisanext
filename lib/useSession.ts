"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export type Rol = "paciente" | "admin";

export interface SesionState {
  user: User | null;
  rol: Rol | null;
  cargando: boolean;
}

/**
 * Sesión real de Firebase Auth. El rol se lee de users/{uid} en Firestore;
 * quien realmente lo protege son las reglas (firestore.rules), no el cliente.
 */
export function useSession(): SesionState {
  const [estado, setEstado] = useState<SesionState>({
    user: null,
    rol: null,
    cargando: true,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setEstado({ user: null, rol: null, cargando: false });
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const rol: Rol = snap.exists() && snap.data().role === "admin" ? "admin" : "paciente";
        setEstado({ user, rol, cargando: false });
      } catch (error) {
        console.error("No se pudo leer el perfil:", error);
        setEstado({ user, rol: "paciente", cargando: false });
      }
    });
    return unsubscribe;
  }, []);

  return estado;
}
