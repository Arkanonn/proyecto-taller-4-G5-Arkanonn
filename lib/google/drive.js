import { google } from "googleapis";
import { auth } from "./auth";

const drive = google.drive({
  version: "v3",
  auth
});

export async function obtenerElecciones() {
  const rootId = process.env.GOOGLE_ROOT_FOLDER_ID;

  const respuesta = await drive.files.list({
    q: `'${rootId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "nextPageToken, files(id, name)",
    pageSize: 100
  });

  return respuesta.data.files || [];
}

/**
 * 
 * @param {*} nombreCarpeta es el nombre de la carpeta de la cual queremos extraer su Spreedsheet
 * @returns el id del Spreadsheet que buscamos
 */
export async function obtenerSpreadsheet(nombreCarpeta) {
  const rootId = process.env.GOOGLE_ROOT_FOLDER_ID;

  // Buscar la carpeta dentro de root
  const carpetas = await drive.files.list({
    q: `'${rootId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "nextPageToken, files(id, name)",
    pageSize: 100
  });

  const carpeta = carpetas.data.files?.find(
    (archivo) => archivo.name === nombreCarpeta
  );

  if (!carpeta) {
    throw new Error("No se encontró la carpeta");
  }

  // Buscar el spreadsheet data dentro de esa carpeta
  const archivos = await drive.files.list({
    q: `'${carpeta.id}' in parents and name = 'data' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
    fields: "files(id, name)",
    pageSize: 100
  });

  const spreadsheet = archivos.data.files?.[0];

  if (!spreadsheet) {
    throw new Error("No se encontró el spreadsheet data");
  }

  return spreadsheet.id;
}


/**
 * Obtiene el PDF informativo de una elección desde Google Drive.
 *
 * @param {*} nombreCarpeta Nombre de la carpeta de la elección.
 * @returns Buffer con el contenido del PDF.
 */
export async function obtenerInformacionPdf(nombreCarpeta) {
  const rootId = process.env.GOOGLE_ROOT_FOLDER_ID;

  // Buscar la carpeta de la elección
  const carpetas = await drive.files.list({
    q: `'${rootId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id, name)",
    pageSize: 100
  });

  const carpeta = carpetas.data.files?.find(
    archivo => archivo.name === nombreCarpeta
  );

  if (!carpeta) {
    throw new Error("No se encontró la carpeta de la elección");
  }

  // Buscar informacion.pdf dentro de la carpeta
  const archivos = await drive.files.list({
    q: `'${carpeta.id}' in parents and name = 'informacion.pdf' and mimeType = 'application/pdf' and trashed = false`,
    fields: "files(id, name)",
    pageSize: 10
  });

  const pdf = archivos.data.files?.[0];

  if (!pdf) {
    throw new Error(
      `No se encontró informacion.pdf en ${nombreCarpeta}`
    );
  }

  // Descargar el contenido del PDF
  const respuesta = await drive.files.get(
    {
      fileId: pdf.id,
      alt: "media"
    },
    {
      responseType: "arraybuffer"
    }
  );

  return Buffer.from(respuesta.data);
}

