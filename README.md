# Qué Sonrisa — turnos para consultorio odontológico

Sitio hecho con Next 14, Tailwind y Firebase (Auth con Google + Firestore).

- **Portada** (`/`) con acceso al login.
- **Login** (`/login`): solo con Google. El perfil se guarda en `users/{uid}`. Si ya hay sesión iniciada, redirige al panel que corresponde.
- **Panel del paciente** (`/panel`): pedir turno (martes y jueves, 09:00 a 16:00, cada 30 min, hasta 60 días adelante), ver "Mis turnos" y cancelar los que todavía no pasaron. Al cancelar, el turno queda marcado como `cancelado` (no se borra) y el horario se libera.
- **Panel de administración** (`/admin`): ver todos los turnos (incluidos los cancelados), confirmarlos, marcarlos como atendidos o eliminarlos.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abrir http://localhost:3000. En Firebase Authentication hay que habilitar el proveedor **Google** y tener `localhost` en los dominios autorizados.

## Reglas de Firestore (importante)

Toda la seguridad está en `firestore.rules`. Hay que publicarlas:

```bash
npm install -g firebase-tools
firebase login
firebase use quesonrisa-2de8f
firebase deploy --only firestore:rules
```

(o copiar el contenido de `firestore.rules` en Firebase Console → Firestore → Reglas).

Qué garantizan las reglas:

- Cada paciente solo lee y cancela **sus** turnos, y solo los que todavía no pasaron.
- Nadie puede ponerse `role: "admin"` a sí mismo.
- Solo el admin lee todos los turnos y cambia su estado.
- Un horario no se puede reservar dos veces: cada reserva crea un documento en `slots` con id `fecha_HHMM`, y la creación falla si ya existe.
- Turno y slot se crean siempre juntos y tienen que coincidir: misma fecha, misma hora, mismo usuario y cada uno apunta al otro. No se pueden crear slots sueltos ni turnos sin su slot.
- Los documentos solo pueden tener los campos esperados (`keys().hasOnly(...)`).
- La fecha tiene que ser martes o jueves, de 09:00 a 16:00 (cada 30 min), futura y dentro de los próximos ~60 días. Las reglas asumen hora de Argentina (UTC-3, sin horario de verano).
- El `nombre` y el `email` del turno tienen que ser los de la cuenta de Google con la que se inició sesión. El motivo tiene un máximo de 500 caracteres.

Después de cambiar las reglas conviene probarlas en Firebase Console → Firestore → Reglas → "Simulador de reglas" (o con el emulador) antes de publicarlas.

## Cómo crear un administrador

El rol admin se asigna **a mano**: entrar una vez con Google, y en Firebase Console → Firestore → `users` → documento con el UID de esa cuenta, cambiar `role` a `admin`.

## Datos de la versión anterior

La primera versión guardaba contraseñas en texto plano en `users` (documentos con ID aleatorio, creados con `addDoc`). Esos documentos ya no se usan: hay que **borrarlos** desde la consola de Firestore (o al menos eliminar el campo `password`).

## Estructura de datos

- `users/{uid}`: `nombre`, `email`, `telefono`, `role` (`paciente` | `admin`), `creadoEl`.
- `turnos/{id}`: `nombre`, `email`, `userId`, `fecha` (`YYYY-MM-DD`), `hora` (`HH:MM`), `motivo`, `estado` (`pendiente` | `confirmado` | `atendido` | `cancelado`), `slotId`, `creadoEl`.
- `slots/{fecha_HHMM}`: `fecha`, `hora`, `userId`, `turnoId`. Solo indica qué horarios están ocupados. Se borra al cancelar o eliminar el turno.
