
import transporter from "@/lib/email/transporter";
import { 
    obtenerSpreadsheet,
    obtenerInformacionPdf
 } from "@/lib/google/drive";
import { obtenerDatosPestana } from "@/lib/google/sheets";

export const runtime = "nodejs";

// Convierte las fechas de Google Sheets a un formato legible.
function formatearFecha(valor) {
    if (!valor) return "No especificada";

    const fecha = String(valor).trim();

    const meses = [
        "enero", "febrero", "marzo", "abril",
        "mayo", "junio", "julio", "agosto",
        "septiembre", "octubre", "noviembre", "diciembre"
    ];

    // Formato YYYY-MM-DD HH:mm
    const iso = fecha.match(
        /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/
    );

    if (iso) {
        const [, anio, mes, dia, hora, minuto] = iso;

        return `${Number(dia)} de ${meses[Number(mes) - 1]} de ${anio}` +
            (hora ? `, ${hora}:${minuto}` : "");
    }

    return fecha;
}

function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

export async function POST(request) {
    // Temporal: disponible únicamente en desarrollo.
    if (process.env.NODE_ENV !== "development") {
        return Response.json(
            { error: "Operación no disponible" },
            { status: 403 }
        );
    }

    try {
        const { eleccionId } = await request.json();
        const id = Number(eleccionId);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return Response.json(
                { error: "ID de elección inválido" },
                { status: 400 }
            );
        }

        // Obtener el PDF antes de generar los tokens
        const informacionPdf = await obtenerInformacionPdf(
            `eleccion-${id}`
        );

        // 1. Ejecutar primero la API de generación.
        const appUrl = (
            process.env.APP_URL ||
            `http://${process.env.DEV_ALLOWED_ORIGIN}:3000`
        ).replace(/\/$/, "");

        const respuestaGeneracion = await fetch(
            `${appUrl}/api/tokens/generar-lote`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    eleccionId: id
                }),
                cache: "no-store"
            }
        );

        const resultadoGeneracion =
            await respuestaGeneracion.json();

        if (!respuestaGeneracion.ok) {
            return Response.json(
                {
                    error: "No se pudieron generar los enlaces",
                    detalle: resultadoGeneracion.error
                },
                { status: respuestaGeneracion.status }
            );
        }

        // 2. Obtener únicamente los enlaces nuevos.
        const enlaces = resultadoGeneracion.enlacesNuevos || [];

        if (enlaces.length === 0) {
            return Response.json({
                mensaje: "No hay nuevos correos para enviar",
                generados: 0,
                enviados: 0,
                fallidos: 0,
                resultados: []
            });
        }

        // 3. Obtener información de la elección desde Google Sheets.
        const spreadsheetId = await obtenerSpreadsheet(`eleccion-${id}`);

        const general = await obtenerDatosPestana(
            spreadsheetId,
            "General"
        );

        if (!general || general.length < 2) {
            throw new Error("No se encontraron datos de la elección");
        }

        // Identificar las columnas por sus encabezados.
        const encabezados = general[0].map(
            valor => String(valor).trim().toLowerCase()
        );

        const indiceId = encabezados.indexOf("id");
        const indiceNombre = encabezados.indexOf("nombre");
        const indiceInicio = encabezados.indexOf("fechainicio");
        const indiceTermino = encabezados.indexOf("fechatermino");

        if (
            indiceId === -1 ||
            indiceNombre === -1 ||
            indiceInicio === -1 ||
            indiceTermino === -1
        ) {
            throw new Error(
                "Faltan columnas necesarias en la pestaña General"
            );
        }

        const datos = general[1];

        // Verificar que corresponda a la elección solicitada.
        if (Number(datos[indiceId]) !== id) {
            throw new Error("El ID de la elección no coincide");
        }

        const nombreEleccion = String(datos[indiceNombre]).trim();
        const fechaInicio = formatearFecha(datos[indiceInicio]);
        const fechaTermino = formatearFecha(datos[indiceTermino]);

        if (!nombreEleccion) {
            throw new Error("La elección no tiene nombre");
        }

        // Preparar contenido HTML.
        const nombreHTML = escaparHTML(nombreEleccion);
        const inicioHTML = escaparHTML(fechaInicio);
        const terminoHTML = escaparHTML(fechaTermino);

        // 4. Enviar los correos.
        const resultados = [];

        for (const item of enlaces) {
            try {
                const enlaceHTML = escaparHTML(item.enlace);

                await transporter.sendMail({
                    
                    from: process.env.SMTP_FROM,
                    to: item.correo,

                    // El asunto corresponde al nombre de la elección.
                    subject: nombreEleccion,

                    text: `Hola:

Te invitamos a participar en la elección ${nombreEleccion}.

Información de la elección:

Fecha de inicio: ${fechaInicio}
Fecha de término: ${fechaTermino}

Puedes participar ingresando mediante el siguiente enlace personal:

${item.enlace}

Recuerda que este enlace es personal y no debes compartirlo.

Saludos,
Equipo organizador`,

                    html: `
                        <h2>${nombreHTML}</h2>

                        <p>Hola:</p>

                        <p>
                            Te invitamos a participar en la elección
                            <strong>${nombreHTML}</strong>.
                        </p>

                        <h3>Información de la elección</h3>

                        <p>
                            <strong>Fecha de inicio:</strong>
                            ${inicioHTML}
                        </p>

                        <p>
                            <strong>Fecha de término:</strong>
                            ${terminoHTML}
                        </p>

                        <p>
                            Puedes participar ingresando mediante
                            el siguiente enlace personal:
                        </p>

                        <p>
                            <a href="${enlaceHTML}">
                                Acceder a la votación
                            </a>
                        </p>

                        <p>
                            Recuerda que este enlace es personal
                            y no debes compartirlo.
                        </p>

                        <p>
                            Saludos,<br>
                            Equipo organizador
                        </p>
                    `,
                attachments: [
                        {
                            filename: "informacion.pdf",
                            content: informacionPdf,
                            contentType: "application/pdf"
                        }
                    ],});

                resultados.push({
                    correo: item.correo,
                    enviado: true
                });

            } catch (error) {
                console.error(
                    `Error enviando correo a ${item.correo}:`,
                    error
                );

                resultados.push({
                    correo: item.correo,
                    enviado: false,
                    error: error.message
                });
            }
        }

        // 5. Resumir los resultados.
        const enviados = resultados.filter(
            resultado => resultado.enviado
        ).length;

        const fallidos = resultados.length - enviados;

        return Response.json({
            mensaje: "Proceso de envío completado",
            eleccion: nombreEleccion,
            generados: enlaces.length,
            enviados,
            fallidos,
            resultados
        });

    } catch (error) {
        console.error("Error en envío de correos:", error);

        return Response.json(
            {
                error: error.message ||
                    "No se pudieron enviar los correos"
            },
            { status: 500 }
        );
    }
}
