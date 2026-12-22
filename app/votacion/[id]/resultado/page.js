
"use client";
import styles from "./resultado.module.css"
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function Resultado() {
  const { id } = useParams();

  const [resultados, setResultados] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function obtenerResultados() {
      try {
        const respuesta = await fetch(
          `/api/votaciones/${id}/resultados`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.error);
        }

        setResultados(datos);

      } catch (error) {
        setError(error.message);
      }
    }

    obtenerResultados();
  }, [id]);

  if (error) {
    return <p>{error}</p>;
  }

  if (!resultados) {
    return <p>Cargando resultados...</p>;
  }

  const maxVotos = Math.max(
    ...resultados.listas.map(lista => lista.votos)
  );

  return (
    <main className={styles.body}>
      <h1>Resultados de la elección</h1>
      <div className={styles.recuento}>
        {resultados.listas.map((lista, i) => (
          <div key={i} className={styles.contenedor}>
            <div
              className={`${styles.lista} ${
                lista.votos === maxVotos ? styles.listaGanadora : ""
              }`}
              key={lista.id}
            >
              <h3>{lista.nombreLista}</h3>
              <p>Votos: {lista.votos}</p>
              <p>{(lista.votos / resultados.totalVotos)*100}%</p>
            </div>
          </div>
            
        ))}
      </div>
      


      <h2>Total de votos: {resultados.totalVotos}</h2>
    </main>
  );
}
