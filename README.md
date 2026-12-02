# Qué Sonrisa — turnos para consultorio odontológico

Sitio hecho con Next 14, Tailwind y Firebase (Auth con Google + Firestore).

- **Portada** (`/`) con acceso al login.
- **Login** (`/login`): solo con Google. El perfil se guarda en `users/{uid}`. Si ya hay sesión, redirige al panel.
- **Panel del paciente** (`/panel`): pedir turno (martes y jueves, 09:00 a 16:00, cada 30 min, hasta 60 días adelante), ver "Mis turnos" y cancelarlos (el turno queda marcado como `cancelado`, no se borra).
- **Panel de administración** (`/admin`): ver todos los turnos, confirmarlos, marcarlos como atendidos o eliminarlos.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abrir http://localhost:3000. En Firebase Authentication hay que habilitar el proveedor **Google** y tener `localhost` (y el dominio donde se publique el sitio) en los dominios autorizados.

## Reglas de Firestore (importante)

Toda la seguridad está en `firestore.rules`. Hay que publicarlas **cada vez que cambien**:

```bash
npm install -g firebase-tools
firebase login
firebase use quesonrisa-2de8f
firebase deploy --only firestore:rules
```

(o copiar el contenido de `firestore.rules` en Firebase Console → Firestore → Reglas → Publicar). Después de publicar, probar una reserva y una cancelación; si algo falla, la consola permite volver a una versión anterior de las reglas.

Qué garantizan las reglas:

- Cada paciente solo lee y cancela **sus** turnos; solo el admin los borra.
- Nadie puede ponerse `role: "admin"` a sí mismo.
- Un turno solo se crea junto con su `slot`, y ambos deben coincidir (fecha, hora, dueño y turno). No se pueden crear slots sueltos para bloquear la agenda.
- Un horario no se puede reservar dos veces: el `slot` tiene id `fecha_HHMM` y la creación falla si ya existe.
- Solo se aceptan los campos esperados, con formato de fecha `AAAA-MM-DD`, horarios de 09:00 a 16:00 cada 30 min y motivo de hasta 500 caracteres.
- El nombre y el mail del turno tienen que coincidir con los de la cuenta de Google.

Limitación conocida: que el día sea martes o jueves y que la fecha no sea pasada solo se controla en la pantalla, no en las reglas.

## Cómo crear un administrador

El rol admin se asigna **a mano**: entrar una vez con Google, y en Firebase Console → Firestore → `users` → documento con el UID de esa cuenta, cambiar `role` a `admin`.

## Datos de la versión anterior

La primera versión guardaba contraseñas en texto plano en `users` (documentos con ID aleatorio, creados con `addDoc`). Esos documentos ya no se usan: hay que **borrarlos** desde la consola de Firestore (o al menos eliminar el campo `password`).

## Estructura de datos

- `users/{uid}`: `nombre`, `email`, `telefono`, `role` (`paciente` | `admin`), `creadoEl`.
- `turnos/{id}`: `nombre`, `email`, `userId`, `fecha` (`YYYY-MM-DD`), `hora` (`HH:MM`), `motivo`, `estado` (`pendiente` | `confirmado` | `atendido` | `cancelado`), `slotId`, `creadoEl`.
- `slots/{fecha_HHMM}`: `fecha`, `hora`, `userId`, `turnoId`. Solo indica qué horarios están ocupados.

## Dependencias

Next 14.2.5 tiene vulnerabilidades conocidas. Para actualizar de forma segura, activar Dependabot en GitHub (Settings → Code security) o correr `npm install next@14` y volver a probar el build.
