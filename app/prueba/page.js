"use client";

import { useEffect } from "react";

export default function Prueba() {
  useEffect(() => {
    console.log("REACT FUNCIONANDO");
  }, []);

  return (
    <div>
      <h1>Prueba de React</h1>
      <button onClick={() => alert("Botón funcionando")}>
        Presionar
      </button>
    </div>
  );
}