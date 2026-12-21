import pool from "@/lib/db";

export const ACCION = {
    ENTRAR_INFO: 0,
    ENTRAR_VOTACION: 1,
    VOTAR: 2,
};

export async function registrarLog(eleccionId, tokenHash, accion, db = pool) {
    try {
        await db.query(
            `INSERT INTO registro_acciones (eleccionid, tokenhash, accion)
             VALUES ($1, $2, $3)`,
            [eleccionId, tokenHash, accion]
        );
    } catch (error) {
        console.error("Error al registrar log:", error);
    }
}