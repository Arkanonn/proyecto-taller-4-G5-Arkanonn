import transporter from "@/lib/email/transporter";

export const runtime = "nodejs";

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

        // 3. Enviar los correos.
        const resultados = [];

        for (const item of enlaces) {
            try {
                await transporter.sendMail({
                    from: process.env.SMTP_FROM,
                    to: item.correo,
                    subject: "Invitación a participar en la elección",
                    text: `Hola:

                    Se encuentra habilitado el proceso de votación.

                    Puedes participar ingresando mediante el siguiente enlace personal:

                    ${item.enlace}

                    Recuerda que este enlace es personal y no debes compartirlo.

                    Saludos,
                    Equipo organizador`,
                    html: `
                        <h2>Invitación a participar en la elección</h2>

                        <p>Hola:</p>

                        <p>
                            Se encuentra habilitado el proceso de votación.
                        </p>

                        <p>
                            Para participar, ingresa mediante el siguiente
                            enlace personal:
                        </p>

                        <p>
                            <a href="${item.enlace}">
                                Acceder a la votación
                            </a>
                        </p>

                        <p>
                            Recuerda que este enlace es personal y no debes
                            compartirlo.
                        </p>

                        <p>Saludos,<br>Equipo organizador</p>
                    `
                });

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

        // 4. Resumir los resultados.
        const enviados = resultados.filter(
            resultado => resultado.enviado
        ).length;

        const fallidos = resultados.length - enviados;

        return Response.json({
            mensaje: "Proceso de envío completado",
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