"use client";

import styles from "./votacion.module.css";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function Votacion() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const [quizRespondido, setQuizRespondido] = useState(null);
  const [seleccionada, setSeleccionada] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [votacion, setVotacion] = useState(null);
  const [error, setError] = useState(null);
  const [tokenValido, setTokenValido] = useState(null);

  const entradaRegistrada = useRef(null);

  // Cargar información de la votación
  useEffect(() => {
    async function cargarVotacion() {
      setVotacion(null);
      setError(null);
      setSeleccionada(null);

      try {
        const respuesta = await fetch(
          `/api/votaciones/${encodeURIComponent(id)}`
        );

        if (!respuesta.ok) {
          throw new Error("No se pudo cargar la votación");
        }

        const datos = await respuesta.json();
        setVotacion(datos);

      } catch (error) {
        setError(error.message);
      }
    }

    if (id) {
      cargarVotacion();
    }
  }, [id]);

  // Verificar token
  useEffect(() => {
    async function comprobarToken() {
      setTokenValido(null);

      if (!token) {
        setTokenValido(false);
        return;
      }

      const clave = `${id}:${token}`;
      const registrar = entradaRegistrada.current !== clave;

      entradaRegistrada.current = clave;

      try {
        const respuesta = await fetch("/api/tokens/verificar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            eleccionId: Number(id),
            token,
            registrar
          })
        });

        if (!respuesta.ok) {
          throw new Error("Error al verificar el token");
        }

        const datos = await respuesta.json();
        setTokenValido(datos.valido);

      } catch (error) {
        console.error("Error al verificar el token:", error);
        setTokenValido(false);
      }
    }

    if (id) {
      comprobarToken();
    }
  }, [id, token]);

  // Verificar si el usuario respondió el quiz
  useEffect(() => {
    async function verificarQuiz() {
      setQuizRespondido(null);

      try {
        const respuesta = await fetch(
          `/api/votaciones/${encodeURIComponent(id)}/quiz/estado?token=${encodeURIComponent(token)}`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.error || "No se pudo verificar el quiz");
        }

        setQuizRespondido(datos.quizRespondido);

        if (datos.quizRespondido === false) {
          router.replace(
            `/quiz/${id}?token=${encodeURIComponent(token)}`
          );
        }

      } catch (error) {
        console.error("Error verificando el quiz:", error);
        setError(error.message);
      }
    }

    if (id && token && tokenValido === true) {
      verificarQuiz();
    }
  }, [id, token, tokenValido, router]);

  // Registrar voto
  async function enviarVoto() {
    if (
      seleccionada === null ||
      enviando ||
      tokenValido !== true
    ) {
      return;
    }

    const confirmar = window.confirm(
      "¿Estás seguro de emitir tu voto? No podrás cambiarlo después."
    );

    if (!confirmar) return;

    setEnviando(true);
    setErrorEnvio("");

    try {
      const respuesta = await fetch(
        `/api/votaciones/${encodeURIComponent(id)}/votar`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            token,
            listaId: seleccionada
          })
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.error || "No se pudo registrar el voto"
        );
      }

      router.replace(`/votacion/${id}/resultado`);

    } catch (error) {
      console.error("Error al votar:", error);
      setErrorEnvio(error.message);
      setEnviando(false);
    }
  }

  if (error) {
    return <div className={styles.body}><h2>{error}</h2></div>;
  }

  if (votacion === null) {
    return (
      <div className={styles.body}>
        <h2>Cargando...</h2>
      </div>
    );
  }

  if (tokenValido === null) {
    return (
      <div className={styles.body}>
        <h2>Verificando autorización...</h2>
      </div>
    );
  }

  if (tokenValido === false) {
    return (
      <div className={styles.body}>
        <h1>Acceso denegado</h1>
        <p>El enlace de votación no es válido o ya fue utilizado.</p>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  if (quizRespondido === null) {
    return (
      <div className={styles.body}>
        <h2>Verificando quiz...</h2>
      </div>
    );
  }

  if (quizRespondido === false) {
    return (
      <div className={styles.body}>
        <h2>Redirigiendo al quiz...</h2>
      </div>
    );
  }

  if (votacion.estado === "pendiente") {
    return (
      <div className={styles.body}>
        <h1>{votacion.nombre}</h1>
        <h2>La votación todavía no comienza</h2>
        <p>
          Fecha de inicio:{" "}
          {new Date(votacion.FechaInicio).toLocaleString("es-CL")}
        </p>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  if (votacion.estado === "finalizada") {
    return (
      <div className={styles.body}>
        <h1>{votacion.nombre}</h1>
        <h2>La votación ha finalizado</h2>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  if (votacion.estado !== "activa") {
    return (
      <div className={styles.body}>
        <h2>La votación no está disponible.</h2>
      </div>
    );
  }

  return (
    <div className={styles.body}>
      <Link className={styles.btn} href="/">
        Home
      </Link>

      <h1>{votacion.nombre}</h1>

      <h2>Listas</h2>

      <div className={styles.contenedor_opciones}>
        {votacion.listas.map((lista) => (
          <button
            className={
              seleccionada === lista.id
                ? styles.opcionSeleccionada
                : styles.opcion
            }
            key={lista.id}
            type="button"
            disabled={enviando}
            onClick={() =>
              setSeleccionada(
                seleccionada === lista.id ? null : lista.id
              )
            }
          >
            <div>
              <h3>{lista.nombreLista}</h3>
            </div>

            <div>
              <p>{lista.descripcion}</p>
            </div>

            <div className={styles.integrantes}>
              <h3>Integrantes:</h3>
              <ul>
                {lista.integrantes.map((integrante, indice) => (
                  <li key={indice}>{integrante}</li>
                ))}
              </ul>
            </div>
          </button>
        ))}
      </div>

      <button
        className={styles.btn}
        onClick={enviarVoto}
        disabled={seleccionada === null || enviando}
      >
        {enviando
          ? "Registrando voto..."
          : seleccionada === null
            ? "Selecciona una lista"
            : "Enviar votación"}
      </button>

      {errorEnvio && (
        <p
          role="alert"
          style={{
            color: "darkred",
            textAlign: "center",
            marginTop: "15px"
          }}
        >
          {errorEnvio}
        </p>
      )}
    </div>
  );
}