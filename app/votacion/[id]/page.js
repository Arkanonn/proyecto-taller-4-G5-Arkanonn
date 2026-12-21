"use client"
import Image from "next/image";

import styles from "./votacion.module.css"

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function Votacion() {
  console.log("COMPONENTE VOTACION EJECUTADO");
  // obtener el id desde el url
  const { id } = useParams();

  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [quizRespondido, setQuizRespondido] = useState(null);
  
  // variable para ver si una opción fue seleccionada y la función que la altera
  const [seleccionada, setSeleccionada] = useState(null);
  
  // variable para ver si se esta enviando el voto y la función que la altera
  const [enviando, setEnviando] = useState(false);
  
  // variable para ver si el voto fue confirmado y la función que la altera
  const [votoConfirmado, setVotoConfirmado] = useState(false);
  
  // variable para ver si hubo un error al enviar el voto y la función que la altera
  const [errorEnvio, setErrorEnvio] = useState("");

  // datos de la votacion
  const [votacion, setVotacion] = useState(null);
  
  // estado para controlar errores
  const [error, setError] = useState(null);
  
  // router para navegar entre paginas
  const router = useRouter();

  // variable que verifica si el token es valido
  const [tokenValido, setTokenValido] = useState(null);

  // recuerda que entrada ya se registró, para no contarla dos veces
  const entradaRegistrada = useRef(null);
  
  // cargador de votaciones
  useEffect(() => {
    async function cargarVotaciones() {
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
      cargarVotaciones();
    }
  }, [id]);

  useEffect(() => {
    async function comprobarToken() {
      setTokenValido(null);

      if (!token) {
        setTokenValido(false);
        return;
      }
      
      // registrar la entrada solo una vez por carga de página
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
            token: token,
            registrar: registrar
          })
        });
        if (!respuesta.ok) {
          throw new Error("Error al verificar el token");
        }
        const datos = await respuesta.json();
        setTokenValido(datos.valido);
      } 
      catch (error) {
        console.error(error);
        setTokenValido(false);
      }
    }

    if (id) {
      comprobarToken();
    }
  }, [id, token]);

  
  useEffect(() => {
    async function verificarQuiz() {
        try {
            console.log("ID:", id);
            console.log("TOKEN:", token);

            const respuesta = await fetch(
                `/api/votaciones/${encodeURIComponent(id)}/quiz/estado?token=${encodeURIComponent(token)}`
            );

            console.log("Estado HTTP:", respuesta.status);

            const datos = await respuesta.json();

            console.log("Respuesta API:", datos);

            if (!respuesta.ok) {
                setError(datos.error || "No se pudo verificar el quiz");
                return;
            }

            setQuizRespondido(datos.quizRespondido);

            if (datos.quizRespondido === false) {
                router.replace(
                    `/quiz/${id}?token=${encodeURIComponent(token)}`
                );
            }

        } catch (error) {
            console.error("Error verificando quiz:", error);
            setError("Error al verificar el quiz");
        }
    }

    if (token && id) {
        verificarQuiz();
    }

  }, [token, id, router]);


  // si el voto fue confirmado, mostrar mensaje de confirmación
  if (votoConfirmado) {
    return (
      <div className={styles.body} style={{
        textAlign: "center",
        padding: "60px 20px"
      }}>
        <h1>¡Voto registrado correctamente!</h1>

        <p>
          Tu voto ha sido guardado exitosamente.
        </p>

        <p>
          Este enlace ya no puede volver a utilizarse.
        </p>

        <Link className="bloque_link" href="/">
          Volver al inicio
        </Link>
      </div>
    );
  }

  if (error) {
    return <h2>{error}</h2>
  }
  
  // mientras obtiene la informacion
  if (votacion === null) {
    return <div className={styles.body}><h2>Cargando...</h2></div>
  }

  // verifica el token
  if (tokenValido === null) {
    return <h2>Verificando autorización...</h2>;
  }
  
  // si el token es invalido
  if (tokenValido === false) {
    return (
      <div className="votacion">
        <h1>Acceso denegado</h1>
        <p>El enlace de votación no es válido o ya fue utilizado.</p>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  // Lo que hara la pagina dependiendo del estado de la votacion
  if (votacion.estado === "pendiente") {
    return (
      <div className="votacion">
        <h1>{votacion.nombre}</h1>
        <h2>La votación todavía no comienza</h2>
        <p>Fecha de inicio: {new Date(votacion.FechaInicio).toLocaleString("es-CL")}</p>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  if (votacion.estado === "finalizada") {
    return (
      <div className="votacion">
        <h1>{votacion.nombre}</h1>
        <h2>La votación ha finalizado</h2>
        <Link href="/">Volver al inicio</Link>
      </div>
    );
  }

  if (votacion.estado !== "activa") {
    return <h2>La votación no está disponible.</h2>;
  }

  // funcion del boton enviar modificada para enviar el voto a la api
  async function enviarVoto() {
    if (
      seleccionada === null ||
      enviando ||
      votoConfirmado ||
      tokenValido !== true
    ) return;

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
            token: token,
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

      setVotoConfirmado(true);

    } catch (error) {
      console.error("Error al votar:", error);
      setErrorEnvio(error.message);
    } finally {
      setEnviando(false);
    }
  }


  // si todo salio bien mostrara esto
  return (

    <div className={styles.body}>
      {/* botón para ir a home*/ }
      <Link className={styles.btn} href={"/"}>Home</Link>

      <h1>{votacion.nombre}</h1>

      <h2>Listas</h2>
      <div className={styles.contenedor_opciones}>
        {votacion.listas.map((lista) => (
          <button
            className={
              seleccionada === lista.id ? styles.opcionSeleccionada : styles.opcion
            }
            key={lista.id}
            type="button"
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
                {lista.integrantes.map((i, indice) => (
                  <li key={indice}>{i}</li>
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
  )
}