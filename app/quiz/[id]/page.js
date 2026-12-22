
"use client";

import styles from "./QuizPublico.module.css";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";

export default function QuizPublico() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const [tokenValido, setTokenValido] = useState(null);
  const [quiz, setQuiz] = useState([]);
  const [error, setError] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [resultados, setResultados] = useState([]);
  const [quizFinalizado, setQuizFinalizado] = useState(false);

  // Cargar el cuestionario y verificar el token
  useEffect(() => {
    async function cargarQuiz() {
      try {
        const respuesta = await fetch(
          `/api/votaciones/${encodeURIComponent(id)}/quiz`
        );

        if (!respuesta.ok) {
          throw new Error("No se pudo cargar el quiz");
        }

        const datos = await respuesta.json();
        setQuiz(datos);

      } catch (error) {
        setError(error.message);
      }
    }

    async function comprobarToken() {
      setTokenValido(null);

      if (!token) {
        setTokenValido(false);
        return;
      }

      try {
        const respuesta = await fetch("/api/tokens/verificar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            eleccionId: Number(id),
            token
          })
        });

        if (!respuesta.ok) {
          throw new Error("Error al verificar el token");
        }

        const datos = await respuesta.json();
        setTokenValido(datos.valido);

      } catch (error) {
        setError(error.message);
        setTokenValido(false);
      }
    }

    if (id) {
      comprobarToken();
      cargarQuiz();
    }

  }, [id, token]);

  // Seleccionar una respuesta
  function seleccionarRespuesta(idPregunta, letra) {
    setRespuestas({
      ...respuestas,
      [idPregunta]: letra
    });
  }

  // Guardar las respuestas y recibir la corrección
  async function guardarRespuestas() {
    try {
      const respuestasOrdenadas = quiz.map(
        pregunta => respuestas[pregunta.id] || ""
      );

      const respuesta = await fetch(
        `/api/votaciones/${id}/quiz/respuestas`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            token,
            respuestas: respuestasOrdenadas
          })
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.error);
      }

      setResultados(resultado.resultados);

      return true;

    } catch (error) {
      console.error("Error al guardar respuestas:", error);
      alert("No se pudieron guardar las respuestas.");
      return false;
    }
  }

  // Finalizar el cuestionario
  async function finalizarQuiz() {

    // Guardar respuestas y obtener corrección
    const guardado = await guardarRespuestas();

    if (!guardado) return;

    try {
      // Actualizar el estado del quiz
      const respuesta = await fetch(
        `/api/votaciones/${id}/quiz/estado`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ token })
        }
      );

      if (!respuesta.ok) {
        alert(
          "Las respuestas se guardaron, pero no se pudo actualizar el estado del quiz."
        );
        return;
      }

      // Mostrar los resultados en la misma página
      setQuizFinalizado(true);

    } catch (error) {
      console.error("Error al finalizar el quiz:", error);
      alert("No se pudo finalizar el cuestionario.");
    }
  }

  // Volver a la votación
  function continuarVotacion() {
    router.push(
      `/votacion/${id}?token=${encodeURIComponent(token)}`
    );
  }

  // Estados de carga y acceso
  if (tokenValido === null) {
    return (
      <div className={styles.body}>
        <p>Verificando acceso...</p>
      </div>
    );
  }

  if (!tokenValido) {
    return (
      <div className={styles.body}>
        <h1>Acceso denegado</h1>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.body}>
        <p>{error}</p>
      </div>
    );
  }

  // Contar respuestas correctas
  const correctas = resultados.filter(
    resultado => resultado.acertada
  ).length;

  return (
    <div className={styles.body}>

      <h1>CUESTIONARIO</h1>

      {!quizFinalizado ? (

        <>
          {quiz.map((pregunta) => (
            <div className={styles.bloque} key={pregunta.id}>

              <p>{pregunta.pregunta}</p>

              {pregunta.opciones.map((opcion) => (
                <div key={opcion.letra}>

                  <button
                    onClick={() =>
                      seleccionarRespuesta(pregunta.id, opcion.letra)
                    }
                    className={
                      respuestas[pregunta.id] === opcion.letra
                        ? styles.opcionSeleccionada
                        : styles.opcion
                    }
                  >
                    {opcion.letra}) {opcion.texto}
                  </button>

                </div>
              ))}

            </div>
          ))}

          <button
            className={styles.btn}
            onClick={finalizarQuiz}
            disabled={
              Object.keys(respuestas).length !== quiz.length ||
              quiz.length === 0
            }
          >
            Enviar
          </button>
        </>

      ) : (

        <>
          <h2>Resultados del cuestionario</h2>

          <h3>
            Respuestas correctas: {correctas} / {quiz.length}
          </h3>

          {quiz.map((pregunta) => {

            const resultado = resultados.find(
              r => r.id === pregunta.id
            );

            if (!resultado) return null;

            return (
              <div className={styles.bloque} key={pregunta.id}>

                <p>{pregunta.pregunta}</p>

                {pregunta.opciones.map((opcion) => {

                  const seleccionada =
                    resultado.seleccionada === opcion.letra;

                  const correcta =
                    resultado.correcta === opcion.letra;

                  let clase = styles.opcion;

                  if (correcta) {
                    clase = styles.respuestaCorrecta;
                  } else if (seleccionada) {
                    clase = styles.respuestaIncorrecta;
                  }

                  return (
                    <div
                      key={opcion.letra}
                      className={clase}
                    >
                      {opcion.letra} {opcion.texto}

                      {seleccionada && " (Tu respuesta)"}

                      {correcta && " ✓ Respuesta correcta"}

                    </div>
                  );

                })}

              </div>
            );

          })}

          <button
            className={styles.btn}
            onClick={continuarVotacion}
          >
            Continuar a la votación
          </button>

        </>

      )}

    </div>
  );
}
