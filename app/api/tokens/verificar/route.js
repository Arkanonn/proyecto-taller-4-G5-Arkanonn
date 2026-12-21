import { verificarToken, generarHash } from "@/lib/tokens";
import { registrarLog, ACCION } from "@/lib/log";

export async function POST(request) {
    try {
        const { eleccionId, token, registrar } = await request.json();

        const valido = await verificarToken(
            eleccionId,
            token
        );

        // Solo se registra si el token es válido y la página lo pide
        if (valido && registrar === true) {
            await registrarLog(
                eleccionId,
                generarHash(token),
                ACCION.ENTRAR_VOTACION
            );
        }

        return Response.json({
            valido
        });

    } catch (error) {
        console.error("Error al verificar token:", error);

        return Response.json(
            { error: "No se pudo verificar el token" },
            { status: 500 }
        );
    }
}