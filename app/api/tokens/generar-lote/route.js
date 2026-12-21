import pool from "@/lib/db";
import { generarToken, generarHash } from "@/lib/tokens";
import { obtenerSpreadsheet } from "@/lib/google/drive";
import { obtenerDatosPestana } from "@/lib/google/sheets";
import {
    mkdir,
    appendFile,
    stat,
    truncate,
    unlink
} from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

export async function POST(request) {
    // Temporal: disponible únicamente en desarrollo.
    if (process.env.NODE_ENV !== "development") {
        return Response.json(
            { error: "Operación no disponible" },
            { status: 403 }
        );
    }

    let cliente;
    let transaccionActiva = false;

    // Datos necesarios para recuperar el archivo si ocurre un error.
    let rutaArchivo = null;
    let archivoExistia = false;
    let escrituraIniciada = false;
    let tamanoOriginal = 0;

    try {
        const { eleccionId } = await request.json();
        const id = Number(eleccionId);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return Response.json(
                { error: "ID de elección inválido" },
                { status: 400 }
            );
        }

        // 1. Buscar el archivo de datos de la elección.
        const spreadsheetId = await obtenerSpreadsheet(`eleccion-${id}`);

        if (!spreadsheetId) {
            return Response.json(
                { error: "No se encontró el archivo de la elección" },
                { status: 404 }
            );
        }

        // 2. Comprobar que el ID de General coincida.
        const general = await obtenerDatosPestana(spreadsheetId, "General");

        const encabezadosGeneral = general[0]?.map(
            valor => String(valor).trim().toLowerCase()
        ) || [];

        const indiceId = encabezadosGeneral.indexOf("id");
        const idEnHoja = general[1]?.[indiceId];

        if (
            indiceId === -1 ||
            String(idEnHoja).trim() !== String(id)
        ) {
            return Response.json(
                { error: "El ID de General no coincide con la elección" },
                { status: 400 }
            );
        }

        // 3. Obtener correos desde Votantes.
        const filas = await obtenerDatosPestana(spreadsheetId, "Votantes");

        const encabezados = filas[0]?.map(
            valor => String(valor).trim().toLowerCase()
        ) || [];

        const indiceCorreo = encabezados.indexOf("correo");

        if (indiceCorreo === -1) {
            return Response.json(
                { error: "No existe la columna correo en Votantes" },
                { status: 400 }
            );
        }

        const correos = filas.slice(1)
            .map(fila => String(fila[indiceCorreo] || "").trim().toLowerCase())
            .filter(correo => correo !== "");

        // 4. Validar correos.
        if (
            correos.length === 0 ||
            correos.some(
                correo => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
            ) ||
            new Set(correos).size !== correos.length
        ) {
            return Response.json(
                { error: "No hay correos válidos o existen correos duplicados" },
                { status: 400 }
            );
        }

        // 5. Iniciar transacción.
        cliente = await pool.connect();
        await cliente.query("BEGIN");
        transaccionActiva = true;

        // Evitar que dos ejecuciones de esta API procesen
        // simultáneamente la misma elección.
        await cliente.query(
            "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
            [`eleccion-${id}`]
        );

        // 6. Consultar qué correos ya tienen token.
        const existentes = await cliente.query(
            `SELECT LOWER(correo) AS correo
             FROM TokensVotacion
             WHERE eleccionId = $1
             AND LOWER(correo) = ANY($2::text[])`,
            [id, correos]
        );

        const correosExistentes = new Set(
            existentes.rows.map(fila => fila.correo)
        );

        // Solo trabajaremos con correos nuevos.
        const correosNuevos = correos.filter(
            correo => !correosExistentes.has(correo)
        );

        const enlacesNuevos = [];

        const appUrl = (
            process.env.APP_URL ||
            `http://${process.env.DEV_ALLOWED_ORIGIN}:3000`
        ).replace(/\/$/, "");

        // 7. Generar tokens únicamente para los correos nuevos.
        for (const correo of correosNuevos) {
            const token = generarToken();
            const hash = generarHash(token);

            const resultado = await cliente.query(
                `INSERT INTO TokensVotacion
                 (eleccionId, correo, tokenHash)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (eleccionId, correo) DO NOTHING
                 RETURNING id`,
                [id, correo, hash]
            );

            // Si otro proceso insertó el correo, no registramos
            // un enlace que no corresponda a un token guardado.
            if (resultado.rowCount === 0) {
                continue;
            }

            const enlace = new URL(`/votacion/${id}`, appUrl);
            enlace.searchParams.set("token", token);

            enlacesNuevos.push({
                correo,
                enlace: enlace.toString()
            });
        }

        // 8. Si no hay enlaces nuevos, finalizar sin modificar el archivo.
        if (enlacesNuevos.length === 0) {
            await cliente.query("COMMIT");
            transaccionActiva = false;

            return Response.json({
                mensaje: "No hay correos nuevos para generar tokens",
                generados: 0,
                existentes: correos.length,
                enlacesNuevos: [],
                archivo: `tokens-eleccion-${id}.txt`
            });
        }

        // 9. Preparar el archivo histórico.
        const carpeta = path.join(process.cwd(), "datos-privados");

        await mkdir(carpeta, { recursive: true });

        rutaArchivo = path.join(
            carpeta,
            `tokens-eleccion-${id}.txt`
        );

        // Comprobar si el archivo existe y guardar su tamaño original.
        try {
            const informacion = await stat(rutaArchivo);
            archivoExistia = true;
            tamanoOriginal = informacion.size;
        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }
        }

        // 10. Agregar los nuevos enlaces al registro histórico.
        escrituraIniciada = true;

        await appendFile(
            rutaArchivo,
            enlacesNuevos
                .map(item => `${item.correo}\n${item.enlace}\n\n`)
                .join(""),
            "utf8"
        );

        // 11. Confirmar la transacción.
        await cliente.query("COMMIT");
        transaccionActiva = false;

        return Response.json({
            mensaje: "Proceso completado",
            generados: enlacesNuevos.length,
            existentes: correos.length - enlacesNuevos.length,
            enlacesNuevos,
            archivo: `tokens-eleccion-${id}.txt`
        });

    } catch (error) {
        // Revertir los cambios en PostgreSQL.
        if (cliente && transaccionActiva) {
            await cliente.query("ROLLBACK").catch(() => {});
            transaccionActiva = false;
        }

        // Recuperar el archivo a su estado anterior.
        if (rutaArchivo && escrituraIniciada) {
            try {
                if (archivoExistia) {
                    await truncate(rutaArchivo, tamanoOriginal);
                } else {
                    await unlink(rutaArchivo).catch(() => {});
                }
            } catch (errorArchivo) {
                console.error(
                    "Error al recuperar el archivo:",
                    errorArchivo
                );
            }
        }

        console.error("Error al generar tokens:", error);

        return Response.json(
            { error: error.message || "No se pudieron generar los tokens" },
            { status: 500 }
        );

    } finally {
        if (cliente) {
            cliente.release();
        }
    }
}
