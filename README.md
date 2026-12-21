# Sistema de Votaciones 

## 1. Descripción general

### Presentación

Nuestro sistema de votaciones es una aplicación web desarrollada como sistema de votaciones electrónicas, cuyo objetivo es permitir la creación y gestión de procesos electorales de manera digital.

La aplicación permite que los administradores gestionen elecciones y que los votantes participen mediante enlaces individuales de acceso. Cada enlace contiene un token único asociado a una elección y a un votante, lo que permite controlar el acceso y evitar que una misma persona emita más de un voto.

La información de las elecciones se obtiene desde hojas de cálculo de Google Sheets, mientras que PostgreSQL se utiliza para gestionar los tokens de acceso y el registro de participación.

### Funcionalidades principales

- **Gestión de elecciones:** permite obtener la información de las elecciones almacenadas en Google Drive.
- **Acceso mediante tokens:** cada votante recibe un enlace individual que permite acceder a una elección.
- **Validación de acceso:** el sistema comprueba que el token sea válido y que corresponda a la elección solicitada.
- **Registro de votos:** permite registrar la participación de los votantes y evitar la reutilización de tokens.
- **Envío de correos electrónicos:** permite distribuir los enlaces individuales de votación a los participantes.
- **Cuestionarios:** permite realizar cuestionarios asociados al proceso electoral y registrar las respuestas de los participantes.
- **Visualización de resultados:** permite consultar los resultados obtenidos en una elección.

---

## 2. Instalación

### Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js y npm.
- PostgreSQL.
- Una cuenta de Google con acceso a Google Drive y Google Sheets.
- Credenciales de una cuenta de servicio de Google.
- Un archivo de credenciales JSON de la cuenta de servicio.

### Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd proyecto-taller-4-G5-Arkanonn
```

### Instalar dependencias

```bash
npm install
```

### Configuración de variables de entorno

Crear un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```env
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_ROOT_FOLDER_ID=

DATABASE_URL=

DEV_ALLOWED_ORIGIN=
```

Descripción de las variables:

| Variable | Descripción |
|---|---|
| `GOOGLE_CLIENT_EMAIL` | Correo de la cuenta de servicio de Google. |
| `GOOGLE_PRIVATE_KEY` | Clave privada asociada a la cuenta de servicio. |
| `GOOGLE_ROOT_FOLDER_ID` | Identificador de la carpeta raíz de Google Drive donde se almacenan las elecciones. |
| `DATABASE_URL` | Cadena de conexión a la base de datos PostgreSQL. |
| `DEV_ALLOWED_ORIGIN` | Dirección IP o dominio utilizado para generar enlaces durante el desarrollo. |

**Importante:** La clave privada debe conservar el formato requerido por Google, incluyendo los saltos de línea correspondientes. Las credenciales y variables de entorno no deben publicarse en el repositorio.

### Configuración de Google Drive

La cuenta de servicio debe tener acceso a la carpeta raíz de Google Drive utilizada por la aplicación.

La estructura esperada es:

```text
root/
├── plantilla/
└── eleccion-1/
    └── data (Google Sheets)
└── eleccion-2/
    └── data (Google Sheets)
```

Cada elección tiene una carpeta propia identificada mediante su ID y contiene una hoja de cálculo con la información correspondiente.

La plantilla contiene la estructura base utilizada para organizar los datos de las elecciones.

### Configuración de PostgreSQL

Se debe disponer de una base de datos PostgreSQL y configurar su dirección de conexión en `DATABASE_URL`.

La base de datos almacena información relacionada con los tokens de acceso, su utilización y el registro de participación en las elecciones.

Las tablas deben crearse utilizando el esquema SQL correspondiente al proyecto.

### Ejecutar la aplicación

Para iniciar el servidor en modo desarrollo:

```bash
npm run dev
```

Por defecto, la aplicación estará disponible en:

```text
http://localhost:3000
```

Para generar una versión de producción:

```bash
npm run build
npm start
```

---

## 3. Arquitectura del sistema

### Vista general

El sistema utiliza una arquitectura cliente-servidor basada en Next.js. El frontend interactúa con las API internas, que se encargan de consultar y modificar la información almacenada en los servicios externos.

### Componentes principales

**Frontend – Next.js**

Es la interfaz con la que interactúan los usuarios. Permite visualizar las elecciones, validar el acceso mediante tokens, emitir votos y participar en cuestionarios.

**Backend – API Routes de Next.js**

Contiene la lógica de negocio del sistema. Se encarga de validar tokens, obtener información de las elecciones, registrar la participación y comunicarse con los servicios externos.

**Google Drive y Google Sheets**

Se utilizan para almacenar la información de las elecciones. Cada elección dispone de una hoja de cálculo con sus datos correspondientes.

**PostgreSQL**

Se utiliza para almacenar y gestionar los tokens individuales de acceso, su estado de utilización y la información necesaria para controlar la participación.

**Servicios de correo electrónico**

Permiten enviar a los votantes sus respectivos enlaces de acceso a las elecciones.

### Diagrama de arquitectura

```mermaid
flowchart TD
    A[Usuario / Votante] --> B[Frontend Next.js]
    B --> C[API interna Next.js]

    C --> D[Google Drive]
    D --> E[Google Sheets]

    C --> F[PostgreSQL]

    C --> G[Servicio de correo electrónico]
    G --> A
```

### Organización del proyecto

La estructura general del proyecto es la siguiente:

```text
proyecto-taller-4-G5-Arkanonn/
│
├── app/
│   ├── api/
│   │   ├── votaciones/
│   │   ├── tokens/
│   │   └── ...
│   │
│   ├── votacion/
│   │   └── [id]/
│   │       └── page.js
│   │
│   ├── quiz/
│   │   └── [id]/
│   │
│   └── ...
│
├── lib/
│   ├── google/
│   │   ├── auth.js
│   │   ├── drive.js
│   │   └── sheets.js
│   │
│   ├── db.js
│   ├── tokens.js
│   └── votaciones.js
│
├── datos privados/
│
├── .env.local
├── package.json
└── README.md
```

Los archivos dentro de `lib/` contienen funciones reutilizables para la conexión con Google, la base de datos y la gestión de las elecciones y los tokens.

---

## 4. API

La aplicación utiliza rutas API internas de Next.js para comunicar el frontend con el backend.

Las solicitudes y respuestas se realizan utilizando el formato JSON, salvo cuando se indique lo contrario.

### 4.1. Obtener elecciones

**Método:** `GET`

**Ruta:**

```http
/api/votaciones
```

Permite obtener información de las elecciones disponibles.

**Parámetros:** No requiere parámetros en la URL.

**Salida:** Información de las elecciones obtenidas desde Google Drive y Google Sheets.

### 4.2. Obtener una elección específica

**Método:** `GET`

**Ruta:**

```http
/api/votaciones/{id}
```

Permite obtener la información correspondiente a una elección específica.

**Parámetros:**

| Parámetro | Tipo | Descripción |
|---|---|---|
| `id` | Número | Identificador de la elección. |

**Salida:** Información de la elección solicitada, incluyendo sus datos y opciones de votación.

### 4.3. Verificar token

**Método:** `POST`

**Ruta:**

```http
/api/tokens/verificar
```

Comprueba si un token de acceso es válido y corresponde a la elección indicada.

**Parámetros del cuerpo:**

```json
{
  "eleccionId": 2,
  "token": "TOKEN_DE_ACCESO"
}
```

| Parámetro | Tipo | Descripción |
|---|---|---|
| `eleccionId` | Número | Identificador de la elección. |
| `token` | String | Token individual del votante. |

**Respuesta exitosa:**

```json
{
  "valido": true
}
```

Si el token no es válido o ya no puede utilizarse:

```json
{
  "valido": false
}
```

**Error del servidor:**

```json
{
  "error": "No se pudo verificar el token"
}
```

### 4.4. Enviar correos de votación

