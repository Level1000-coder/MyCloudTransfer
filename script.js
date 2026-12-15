
// SUBIR ARCHIVOS A GOOGLE DRIVE

botonSubir.addEventListener("click", async function() {

    if (!tokenGoogle || archivosSeleccionados.length === 0) {
        estadoSubida.textContent = "Conecta Google y selecciona archivos.";
        return;
    }

    botonSubir.disabled = true;
    estadoSubida.textContent = "Preparando archivos...";

    let exitosos = 0;
    let errores = 0;

    for (const archivo of archivosSeleccionados) {

        try {

            estadoSubida.textContent = "Subiendo: " + archivo.name;

            const nombre = archivo.nombreDestino || archivo.name;

            const metadata = {
                name: nombre
            };

            const contenido = new FormData();

            contenido.append(
                "metadata",
                new Blob(
                    [JSON.stringify(metadata)],
                    { type: "application/json" }
                )
            );

            contenido.append("file", archivo);

            const respuesta = await fetch(
                "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
                {
                    method: "POST",
                    headers: {
                        "Authorization": "Bearer " + tokenGoogle
                    },
                    body: contenido
                }
            );

            if (!respuesta.ok) {
                const error = await respuesta.json();
                throw new Error(error.error?.message || "Error al subir");
            }

            exitosos++;

        } catch (error) {

            console.error(error);
            errores++;

        }

    }

    estadoSubida.textContent =
        "Proceso terminado. Subidos: " + exitosos +
        ". Errores: " + errores + ".";

    botonSubir.disabled = false;

});
