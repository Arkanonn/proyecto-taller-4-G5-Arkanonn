
import { obtenerSpreadsheet } from "@/lib/google/drive";

import {
  obtenerDatosPestana,
  convertirFilasAObjetos,
  convertirFilasAListas
} from "@/lib/google/sheets";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Obtener el spreadsheet de la elección
    const spreadsheetId = await obtenerSpreadsheet(`eleccion-${id}`);

    // Obtener información general
    const filasGeneral = await obtenerDatosPestana(
      spreadsheetId,
      "General"
    );

    const general = convertirFilasAObjetos(filasGeneral)[0];

    if (!general?.FechaTermino) {
      return Response.json(
        { error: "No se encontró la fecha de término" },
        { status: 404 }
      );
    }

    // Comprobar que la elección haya finalizado
    const fechaTermino = new Date(general.FechaTermino);

    if (Number.isNaN(fechaTermino.getTime())) {
      return Response.json(
        { error: "La fecha de término no es válida" },
        { status: 500 }
      );
    }

    if (Date.now() < fechaTermino.getTime()) {
      return Response.json(
        { error: "Los resultados aún no están disponibles" },
        { status: 403 }
      );
    }

    // Obtener las listas
    const filasInfo = await obtenerDatosPestana(
      spreadsheetId,
      "Info"
    );

    const listas = convertirFilasAListas(filasInfo);

    // Obtener los votos
    const filasLog = await obtenerDatosPestana(
      spreadsheetId,
      "Votos"
    );

    const votos = convertirFilasAObjetos(filasLog);

    // Contar votos por lista
    const conteo = {};

    for (const voto of votos) {
      if (!voto.idVoto || !voto.listaId) continue;

      conteo[String(voto.listaId)] =
        (conteo[String(voto.listaId)] || 0) + 1;
    }

    // Asociar los votos con sus respectivas listas
    const resultados = listas.map(lista => ({
      id: String(lista.id),
      nombreLista: lista.nombreLista,
      votos: conteo[String(lista.id)] || 0
    }));

    // Calcular el total de votos
    const totalVotos = resultados.reduce(
      (total, lista) => total + lista.votos,
      0
    );

    return Response.json({
      listas: resultados,
      totalVotos
    });

  } catch (error) {
    console.error("Error al obtener resultados:", error);

    return Response.json(
      { error: "No se pudieron obtener los resultados" },
      { status: 500 }
    );
  }
}
