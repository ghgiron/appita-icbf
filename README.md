# Portal Evidencias ITA - ICBF

Aplicación web para la gestión, reporte, validación y auditoría de evidencias de la **Matriz ITA (Índice de Transparencia y Acceso a la Información)** del ICBF (Resolución 1519 de 2020 / Ley 1712).

El proyecto está compuesto por:
1. **Frontend (React + TypeScript + Vite + Tailwind CSS)** conectado a **Firebase Auth** y **Cloud Firestore**.
2. **Microservicio de validación de URLs (`validator_service/`)** en **Python (FastAPI)** para comprobar disponibilidad HTTP y detectar errores comunes de CMS en los enlaces de evidencia.

---

## Arquitectura del Proyecto

```text
appITA/
├── index.html                          # Punto de entrada HTML (fuentes Outfit e Inter)
├── package.json                        # Scripts y dependencias del frontend
├── vite.config.ts                      # Configuración de Vite (puerto 3000)
├── tailwind.config.js                  # Configuración de Tailwind CSS
├── tsconfig.json                       # Configuración de TypeScript
├── firebase.json                       # Configuración de Firestore Rules y Hosting (dist/)
├── .firebaserc                         # Proyecto Firebase por defecto (appita-icbf-gio)
├── firestore.rules                     # Reglas de seguridad de Cloud Firestore
├── .env.example                        # Plantilla de variables de entorno
├── src/
│   ├── main.tsx                        # Bootstrap de React
│   ├── App.tsx                         # Enrutamiento/vistas según autenticación y rol
│   ├── index.css                       # Estilos globales
│   ├── types/
│   │   └── index.ts                    # Interfaces TypeScript (UserProfile, ItaEvidence, ItaPeriod, ItaNumeral)
│   ├── firebase/
│   │   ├── config.ts                   # Inicialización de Firebase SDK (con fallback mock en dev)
│   │   ├── auth.ts                     # Registro, login, logout y consulta de perfil
│   │   └── db.ts                       # CRUD en Firestore para evidencias, listas, vigencias y numerales
│   └── components/
│       ├── AdminITAParametrization.tsx # Parametrización de vigencias y numerales ITA (auditor)
│       ├── ConfiguracionListas.tsx     # Configuración de áreas, numerales y actividades
│       ├── DashboardAuditoria.tsx      # Panel de auditoría para aprobar/rechazar evidencias
│       ├── PanelRetroalimentacion.tsx  # Vista de retroalimentación y correcciones
│       ├── ReporteEvidencias.tsx       # Formulario/gestión de reporte de evidencias
│       └── UserITAReport.tsx           # Reporte de numerales asignados al área misional
└── validator_service/
    ├── main.py                         # API FastAPI con endpoint POST /validate-url
    ├── requirements.txt                # Dependencias Python
    └── test_validator.py               # Pruebas del validador
```

---

## Roles y Flujo de Datos

Existen dos roles (`UserRole` en `src/types/index.ts`):
- **`area_misional`**: Rol asignado por defecto al registrarse. Puede crear, editar y eliminar sus propias evidencias mientras estén en estado `Pendiente Revisión`. Solo consulta sus propios registros.
- **`drc_auditor`** (*Dirección de Relación con el Ciudadano*): Puede ver todas las evidencias, aprobarlas o rechazarlas (con motivo obligatorio), parametrizar vigencias/numerales ITA, duplicar matrices entre vigencias y administrar las listas de configuración.

### Estructura de Colecciones en Firestore
- `/users/{userId}` — Perfil y rol del usuario.
- `/artifacts/{appId}/public/data/ita_evidences/{evidenceId}` — Evidencias reportadas.
- `/artifacts/{appId}/public/data/ita_configs/lists` — Listas de áreas, numerales y actividades.
- `/artifacts/{appId}/public/data/ita_periods/{VIGENCIA_YEAR}` — Vigencias anuales.
- `/artifacts/{appId}/public/data/ita_numerals/{numeralId}` — Numerales parametrizados por vigencia.

> **Nota de seguridad:** Las reglas en `firestore.rules` impiden que un usuario se auto-asigne el rol `drc_auditor` desde el cliente.

---

## Requisitos Previos

- **Node.js** 18+ y **npm**
- **Python** 3.10+ (para el microservicio `validator_service`)
- **Firebase CLI** (opcional, para despliegues): `npm install -g firebase-tools`

---

## Configuración y Ejecución Local

### 1. Frontend (React + Vite)

```bash
# Instalar dependencias
npm install

# Copiar variables de entorno y completar con credenciales de Firebase
cp .env.example .env

# Iniciar servidor de desarrollo (http://localhost:3000)
npm run dev
```

Otros scripts disponibles en `package.json`:
```bash
npm run build    # Compila TypeScript y genera build de producción en dist/
npm run preview  # Previsualiza el build de producción
```

> Si `.env` no está configurado, `src/firebase/config.ts` usa valores *mock* para evitar que la aplicación falle al cargar localmente.

### 2. Microservicio Validador de URLs (FastAPI)

```bash
cd validator_service

# Crear y activar entorno virtual
python3 -m venv .venv
source .venv/bin/activate   # En Windows: .venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt

# Levantar el servidor en http://0.0.0.0:8000
python main.py
```

#### Endpoint principal
- **`POST /validate-url`**
  - Body: `{ "url": "https://ejemplo.gov.co/evidencia" }`
  - Comportamiento:
    1. Valida que la URL use `http://` o `https://`.
    2. Simula respuesta válida para dominios corporativos de **SharePoint/Intranet** o IPs privadas (por requerir VPN/credenciales).
    3. Realiza `GET` con timeout de 10 segundos y verifica código HTTP `200`.
    4. Analiza el HTML con **BeautifulSoup** buscando mensajes de error/búsqueda vacía de CMS (`no se encontraron resultados`, `no tiene permiso para ver`, `página no encontrada`, `error en la consulta`, `acceso denegado`).
    5. Si la respuesta es un binario (ej. PDF) y devuelve `200`, lo marca como válido omitiendo el parseo HTML.

---

## Despliegue en Firebase

El proyecto está configurado para desplegarse en **Firebase Hosting** (`dist/`) junto con las reglas de **Firestore** (`firestore.rules`):

```bash
# Compilar el frontend
npm run build

# Desplegar Hosting y Firestore Rules
firebase deploy --only hosting,firestore:rules
```

---

## Notas para quien retome el proyecto

1. **Variables de entorno:** Nunca subas `.env` al repositorio. Usa `.env.example` como referencia.
2. **Proyecto Firebase:** `.firebaserc` apunta actualmente a `appita-icbf-gio`. Si trabajas en otro entorno, cámbialo o usa `firebase use <tu-proyecto>`.
3. **Asignación de auditores:** El primer usuario `drc_auditor` debe promoverse directamente desde la consola de Firebase (colección `users/{uid}`, campo `role`).
4. **Microservicio de validación:** Si se despliega en producción, recuerda restringir `allow_origins` en `validator_service/main.py` al dominio del frontend.
