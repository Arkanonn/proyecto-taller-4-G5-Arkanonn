
# Sistema de Votaciones Electrónicas

## 1. Descripción general

### Presentación

Nuestro sistema de votaciones es una aplicación web desarrollada con **Next.js y JavaScript**, cuyo objetivo es permitir la creación y gestión de procesos electorales de manera digital.

La aplicación permite que los administradores gestionen elecciones y que los votantes participen mediante enlaces individuales de acceso. Cada enlace contiene un token único asociado a una elección y a un votante, lo que permite controlar el acceso y evitar que una misma persona emita más de un voto.

La información de las elecciones se obtiene desde hojas de cálculo de Google Sheets, almacenadas en Google Drive. PostgreSQL se utiliza para gestionar los tokens de acceso y los estados necesarios para controlar la participación.

### Funcionalidades principales

- **Gestión de elecciones:** permite obtener la información de las elecciones almacenadas en Google Drive.
- **Acceso mediante tokens:** cada votante recibe un enlace individual que permite acceder a una elección.
- **Validación de acceso:** el sistema comprueba que el token sea válido y que corresponda a la elección solicitada.
- **Registro de votos:** permite registrar la participación de los votantes y controlar la reutilización de tokens.
- **Envío de correos electrónicos:** permite distribuir los enlaces individuales de votación a los participantes.
- **Documentación de elecciones:** adjunta un archivo PDF con información de la elección en los correos enviados.
- **Cuestionarios:** permite realizar cuestionarios asociados al proceso electoral, registrar respuestas y mostrar su corrección.
- **Visualización de resultados:** permite consultar los resultados obtenidos en una elección una vez finalizado el proceso electoral.
- **Sistema de logs:** registra eventos y operaciones del proceso electoral, almacenando la información tanto en Google Sheets como en PostgreSQL.

---

## 2. Tecnologías utilizadas

| Tecnología | Uso |
|---|---|
| Next.js | Framework para el desarrollo del frontend y backend. |
| React | Construcción de interfaces de usuario. |
| JavaScript | Lenguaje principal del proyecto. |
| PostgreSQL | Almacenamiento de tokens, estados de participación y registros de eventos del sistema. |
| Neon | Servicio de alojamiento de PostgreSQL. |
| Google Drive API | Acceso a carpetas y archivos de las elecciones. |
| Google Sheets API | Lectura y escritura de información electoral. |
| Nodemailer / SMTP | Envío de correos electrónicos. |

---

## 3. Instalación

### 3.1. Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js y npm.
- Una base de datos PostgreSQL.
- Una cuenta de Google Cloud.
- Google Drive API y Google Sheets API habilitadas.
- Una cuenta de servicio de Google con acceso a la carpeta de Drive.
- Una cuenta de correo con acceso SMTP.
- Las variables de entorno correspondientes.

### 3.2. Clonar el repositorio

```bash
git clone https://github.com/Dieqoloco/proyecto-taller-4-G5.git
cd proyecto-taller-4-G5
```

### 3.3. Instalar dependencias

```bash
npm install
```

### 3.4. Configuración de variables de entorno

Crear un archivo `.env.local` en la raíz del proyecto.

La siguiente plantilla contiene las variables utilizadas por la aplicación:

```env
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_ROOT_FOLDER_ID=

DATABASE_URL=

DEV_ALLOWED_ORIGIN=
APP_URL=

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
```

#### Descripción de las variables

| Variable | Descripción |
|---|---|
| `GOOGLE_CLIENT_EMAIL` | Correo de la cuenta de servicio de Google Cloud utilizada para autenticar las solicitudes a las API de Google. |
| `GOOGLE_PRIVATE_KEY` | Clave privada asociada a la cuenta de servicio. Debe conservar el formato PEM y representar correctamente los saltos de línea mediante `\n`. |
| `GOOGLE_ROOT_FOLDER_ID` | Identificador de la carpeta raíz de Google Drive donde se almacenan las elecciones y la plantilla. |
| `DATABASE_URL` | Cadena de conexión a la base de datos PostgreSQL. |
| `DEV_ALLOWED_ORIGIN` | Dirección IP o dominio utilizado para construir la URL local cuando no se encuentra definida `APP_URL`. |
| `SMTP_HOST` | Servidor SMTP utilizado para enviar correos. Para Gmail se utiliza `smtp.gmail.com`. |
| `SMTP_PORT` | Puerto del servidor SMTP. Para la configuración habitual de Gmail con STARTTLS se utiliza el puerto `587`. |
| `SMTP_USER` | Cuenta de correo utilizada para autenticarse en el servidor SMTP. |
| `SMTP_PASSWORD` | Contraseña de aplicación o credencial SMTP de la cuenta remitente. |
| `SMTP_FROM` | Dirección que aparecerá como remitente de los correos. |
| `APP_URL` | URL base de la aplicación. Se utiliza para construir enlaces de acceso y realizar solicitudes internas. Tiene prioridad sobre `DEV_ALLOWED_ORIGIN`. |

**Importante:**

- No publicar el archivo `.env.local` en el repositorio.
- No compartir claves privadas, contraseñas, tokens ni cadenas de conexión.
- La clave privada de Google debe conservar su formato y saltos de línea.
- Si se utiliza Gmail, se recomienda una contraseña de aplicación en lugar de la contraseña habitual de la cuenta.
- En producción, las variables deben configurarse directamente en el servicio donde se despliegue la aplicación.

### 3.5. Configuración de Google Drive

La aplicación utiliza una cuenta de servicio de Google para acceder a los archivos almacenados en Drive.

Para configurarla:

1. Crear o seleccionar un proyecto en Google Cloud.
2. Habilitar Google Drive API y Google Sheets API.
3. Crear una cuenta de servicio.
4. Generar las credenciales correspondientes.
5. Configurar `GOOGLE_CLIENT_EMAIL` y `GOOGLE_PRIVATE_KEY`.
6. Compartir la carpeta raíz de Google Drive con el correo de la cuenta de servicio.
7. Copiar el identificador de la carpeta raíz y asignarlo a `GOOGLE_ROOT_FOLDER_ID`.

#### Estructura de Google Drive

La estructura utilizada por el sistema es:

```text
root/
├── eleccion-1/
│   ├── data (Google Sheets)
│   └── informacion.pdf
│
├── eleccion-2/
│   ├── data (Google Sheets)
│   └── informacion.pdf
│
└── ...
```

Cada elección dispone de una carpeta identificada mediante su ID.

- `root`: carpeta principal configurada mediante `GOOGLE_ROOT_FOLDER_ID`.
- `plantilla`: contiene la estructura base utilizada para organizar los datos de las elecciones.
- `eleccion-{id}`: carpeta correspondiente a una elección.
- `data`: hoja de cálculo de Google Sheets que contiene la información de la elección.
- `informacion.pdf`: documento informativo que se adjunta a los correos enviados a los votantes.

**Importante:** el archivo `data` es una hoja de cálculo, no una carpeta. Los nombres de las carpetas y archivos deben respetarse para que el backend pueda encontrarlos correctamente.

#### Organización de las hojas de cálculo

Las hojas de cálculo contienen distintas pestañas para organizar la información electoral.

| Pestaña | Descripción |
|---|---|
| `General` | Datos generales de la elección, como ID, nombre, fechas y estado. |
| `Info` | Información de las listas, descripciones e integrantes. |
| `Votantes` | Información de los participantes, incluyendo sus correos electrónicos. |
| `Log` | Registro de eventos relacionados con la participación. |
| `Quiz` | Preguntas, alternativas y respuestas correctas del cuestionario. |
| `Resultados` | 	Registro de los votos emitidos, incluyendo identificador, lista seleccionada y fecha y hora|

Los nombres de las pestañas y sus encabezados deben coincidir con los utilizados por el código.

### 3.6. Configuración de PostgreSQL

Se debe disponer de una base de datos PostgreSQL y configurar su cadena de conexión en `DATABASE_URL`.

La base de datos almacena información relacionada con:

- Hashes de los tokens de acceso.
- Asociación de los tokens con sus respectivas elecciones.
- Estado de utilización de los tokens.
- Estado de respuesta del cuestionario.
- Registros de eventos del sistema de logs.

El sistema utiliza PostgreSQL para mantener información de control de acceso y participación, además de conservar un historial de eventos del proceso electoral.

Los registros de logs también se almacenan en Google Sheets, permitiendo mantener ambos registros.

Las tablas y columnas necesarias deben crearse utilizando el esquema SQL correspondiente al proyecto.

### 3.7. Configuración del correo electrónico

El sistema utiliza SMTP para enviar los enlaces individuales a los votantes.

Para utilizar Gmail:

1. Habilitar la verificación en dos pasos de la cuenta remitente.
2. Generar una contraseña de aplicación, si la cuenta permite utilizarla.
3. Configurar las variables SMTP en `.env.local`.
4. Comprobar que la cuenta pueda enviar correos mediante SMTP.

La contraseña de aplicación debe configurarse en `SMTP_PASSWORD`.

### 3.8. Ejecutar la aplicación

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

## 4. Arquitectura del sistema

### 4.1. Vista general

El sistema utiliza una arquitectura cliente-servidor basada en Next.js. El frontend interactúa con las API internas, que se encargan de consultar y modificar la información almacenada en los servicios externos.

### 4.2. Componentes principales

**Frontend – Next.js y React**

Es la interfaz con la que interactúan los usuarios. Permite visualizar las elecciones, validar el acceso mediante tokens, emitir votos, responder cuestionarios y consultar resultados.

**Backend – API Routes de Next.js**

Contiene la lógica de negocio del sistema. Se encarga de validar tokens, obtener información de las elecciones, registrar la participación y comunicarse con los servicios externos.

**Google Drive y Google Sheets**

Se utilizan para almacenar y organizar la información de las elecciones, listas, votantes y cuestionarios.

**PostgreSQL**

Se utiliza para almacenar y gestionar los tokens individuales de acceso, los estados necesarios para controlar la participación y los registros del sistema de logs.

**Sistema de logs**

Permite mantener un historial de eventos del proceso electoral. Los registros se almacenan tanto en Google Sheets como en PostgreSQL.

**Servicio SMTP**

Permite enviar los enlaces individuales a los votantes y adjuntar el documento informativo de cada elección.

### 4.3. Diagrama de arquitectura

```mermaid
flowchart TD
    A[Administrador / Votante] --> B[Frontend Next.js]
    B --> C[API Routes de Next.js]

    C --> D[Google Drive API]
    D --> E[Google Sheets API]

    C --> F[PostgreSQL / Neon]

    C --> G[Nodemailer / SMTP]
    G --> H[Correo del votante]

    C --> I[Sistema de logs]
    I --> E
    I --> F
```

### 4.4. Organización del proyecto

La estructura general del proyecto es la siguiente:

```text
proyecto-taller-4-G5-Arkanonn/
│
├── app/
│   ├── api/
│   │   ├── tokens/
│   │   └── votaciones/
│   │
│   ├── votacion/
│   │   └── [id]/
│   │       ├── page.js
│   │       └── resultado/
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
├── scripts/
│   └── enviar-enlaces.ps1
│
├── datos privados/
│
├── .env.local
├── package.json
└── README.md
```

Descripción de las carpetas principales:

- `app/`: páginas y rutas API de Next.js.
- `app/api/`: endpoints que procesan las solicitudes del frontend.
- `app/votacion/`: páginas relacionadas con las votaciones y sus resultados.
- `app/quiz/`: páginas del cuestionario.
- `lib/google/`: funciones para autenticarse y trabajar con Google Drive y Google Sheets.
- `lib/db.js`: conexión con PostgreSQL.
- `lib/tokens.js`: funciones relacionadas con la generación, hash y verificación de tokens.
- `lib/votaciones.js`: funciones auxiliares relacionadas con las elecciones.
- `scripts/`: scripts de apoyo para ejecutar tareas del proyecto.
- `datos privados/`: ubicación local destinada a archivos privados generados por el sistema, como los enlaces de acceso.

---

## 5. Funcionamiento del sistema

### 5.1. Gestión de votaciones

Cada elección cuenta con su propia carpeta en Google Drive, donde se almacena la hoja de cálculo con la información correspondiente.

### 5.2. Autenticación mediante tokens

Cada votante recibe un enlace único con un token asociado a una elección. Los tokens se almacenan en PostgreSQL mediante hashes, evitando guardar los valores originales.

### 5.3. Envío de correos

El sistema permite enviar enlaces de acceso a los votantes mediante correo electrónico. Los mensajes incluyen el enlace de votación y el documento PDF informativo correspondiente.

### 5.4. Sistema de quiz

Antes de acceder a la votación, los participantes deben responder un cuestionario. El sistema registra sus respuestas y permite mostrar la corrección una vez enviado.

### 5.5. Sistema de votación

Una vez completadas las etapas anteriores, el participante puede seleccionar una lista y confirmar su voto.

El frontend envía el token y el identificador de la lista seleccionada al backend. El servidor valida la solicitud y registra el voto en la hoja de cálculo correspondiente.

Cuando el servidor confirma que el voto fue registrado correctamente, el frontend redirige al participante a la página de resultados.

### 5.6. Sistema de logs

Se implementó un sistema de registro de eventos (*logs*) para mantener un historial de las operaciones realizadas durante el proceso electoral.

Los registros se almacenan tanto en Google Sheets como en PostgreSQL, permitiendo conservar un historial de eventos en ambos sistemas.

### 5.7. Visualización de resultados

La página de resultados permite consultar la información obtenida durante el proceso electoral.

La disponibilidad de los resultados depende del estado de la elección:

- Si la elección todavía no ha finalizado, se informa que los resultados estarán disponibles cuando termine.
- Si la elección ha finalizado, se permite consultar los resultados.

La validación del estado de la elección se realiza desde el backend antes de entregar los resultados.

---

## 6. API

La aplicación utiliza rutas API internas de Next.js para comunicar el frontend con el backend.

Las solicitudes y respuestas se realizan utilizando JSON, salvo cuando se indique lo contrario.

### 6.1. Obtener elecciones

**Método:** `GET`

**Ruta:**

```http
/api/votaciones
```

Permite obtener información de las elecciones disponibles desde Google Drive y Google Sheets.

**Parámetros:** no requiere parámetros en la URL.

### 6.2. Obtener una elección específica

**Método:** `GET`

**Ruta:**

```http
/api/votaciones/{id}
```

Obtiene la información correspondiente a una elección específica, incluyendo sus datos y listas.

| Parámetro | Tipo | Descripción |
|---|---|---|
| `id` | Número | Identificador de la elección. |

### 6.3. Verificar token

**Método:** `POST`

**Ruta:**

```http
/api/tokens/verificar
```

Comprueba si un token corresponde a la elección indicada y si puede utilizarse.

**Cuerpo de la solicitud:**

```json
{
  "eleccionId": 2,
  "token": "TOKEN_DE_ACCESO",
  "registrar": true
}
```

| Parámetro | Tipo | Descripción |
|---|---|---|
| `eleccionId` | Número | Identificador de la elección. |
| `token` | String | Token individual del votante. |
| `registrar` | Boolean | Indica si se debe registrar la entrada, según la lógica del backend. |

**Respuesta exitosa:**

```json
{
  "valido": true
}
```

Si el token no puede utilizarse:

```json
{
  "valido": false
}
```

### 6.4. Generar enlaces individuales

**Método:** `POST`

**Ruta:**

```http
/api/tokens/generar-lote
```

Genera los tokens y enlaces individuales correspondientes a una elección, utilizando la información de sus votantes.

El proceso utiliza el ID de la elección y actualiza la información de tokens almacenada en PostgreSQL.

Los enlaces generados se utilizan posteriormente para enviar los correos.

### 6.5. Enviar correos de votación

**Método:** `POST`

**Ruta:**

```http
/api/tokens/enviar-correos
```

Inicia el proceso de generación de enlaces y envío de correos para una elección.

**Cuerpo de la solicitud:**

```json
{
  "eleccionId": 2
}
```

El endpoint:

1. Solicita la generación de enlaces individuales.
2. Obtiene el documento `informacion.pdf`.
3. Consulta la información general de la elección.
4. Envía un correo individual a cada destinatario.
5. Adjunta el documento informativo.
6. Informa cuántos correos fueron enviados correctamente y cuántos fallaron.

**Restricción actual:** el endpoint contiene una validación que permite su ejecución únicamente cuando `NODE_ENV` es `development`.

### 6.6. Obtener preguntas del cuestionario

**Método:** `GET`

**Ruta:**

```http
/api/votaciones/{id}/quiz
```

Obtiene las preguntas y alternativas del cuestionario asociado a una elección.

Las respuestas correctas no se entregan en esta consulta inicial.

### 6.7. Guardar respuestas del cuestionario

**Método:** `POST`

**Ruta:**

```http
/api/votaciones/{id}/quiz/respuestas
```

Recibe las respuestas del participante, las guarda en Google Sheets y obtiene la corrección desde la información del cuestionario.

El endpoint utiliza el token para identificar y validar la participación.

### 6.8. Consultar estado del cuestionario

**Método:** `GET`

**Ruta:**

```http
/api/votaciones/{id}/quiz/estado?token=TOKEN_DE_ACCESO
```

Comprueba si el participante ya respondió el cuestionario.

La respuesta incluye el estado `quizRespondido`, utilizado por el frontend para decidir si debe permitir el acceso a la votación o redirigir al cuestionario.

### 6.9. Registrar un voto

**Método:** `POST`

**Ruta:**

```http
/api/votaciones/{id}/votar
```

Registra el voto del participante para la lista seleccionada.

**Cuerpo de la solicitud:**

```json
{
  "token": "TOKEN_DE_ACCESO",
  "listaId": 1
}
```

| Parámetro | Tipo | Descripción |
|---|---|---|
| `token` | String | Token individual utilizado para validar la participación. |
| `listaId` | Número o identificador | Identificador de la lista seleccionada. |

Cuando el servidor confirma el registro del voto, el frontend redirige a la página de resultados.

### 6.10. Consultar resultados

**Método:** `GET`

**Ruta:**

```http
/api/votaciones/{id}/resultados
```

Obtiene los resultados de una elección específica, incluyendo la cantidad de votos obtenidos por cada lista.

El backend verifica que la elección haya finalizado antes de entregar los resultados. Si todavía se encuentra activa, no permite acceder a ellos.

La información se presenta en la página:

```http
/votacion/{id}/resultado
```
---

## 7. Scripts disponibles

### 7.1. Envío de enlaces desde npm

El proyecto dispone de un script de PowerShell ubicado en:

```text
scripts/enviar-enlaces.ps1
```

Este script permite iniciar el envío de enlaces desde la terminal mediante un comando registrado en `package.json`.

Ejemplo para la elección con ID `2`:

```bash
npm run enviar-enlaces 2
```

El comando ejecuta el proceso de envío de correos para la elección indicada.

Para utilizarlo, el servidor debe estar disponible en la dirección configurada en `APP_URL`.

---

## 8. Seguridad y consideraciones

- Los registros del sistema de logs se almacenan en Google Sheets y PostgreSQL para conservar un historial de los eventos del proceso electoral.
- Los tokens son individuales y están asociados a una elección.
- PostgreSQL almacena el hash de los tokens, no el token original.
- Las operaciones sensibles deben validarse en el backend.
- Las respuestas correctas del cuestionario no deben exponerse antes de que el participante envíe sus respuestas.
- Los resultados no deben entregarse antes de que la elección finalice.
- Las credenciales de Google, PostgreSQL y SMTP deben mantenerse en variables de entorno.
- El archivo `.env.local` no debe publicarse en el repositorio.
- El directorio `datos privados/` no debe contener archivos que se publiquen en el repositorio.
- El acceso a Google Drive debe limitarse a las cuentas y servicios que correspondan.
- El endpoint de envío de correos está restringido actualmente al entorno de desarrollo.
- Antes de desplegar la aplicación en producción se deben revisar las restricciones de entorno, la protección de las API y los permisos de los servicios externos.

---

## 9. Estado de la documentación

Este README describe la arquitectura, configuración y funcionalidades desarrolladas en el sistema hasta el momento.

Cualquier modificación en las rutas API, nombres de pestañas, estructura de Google Sheets, variables de entorno o esquema de PostgreSQL debe reflejarse también en este documento.
