
// CONFIGURACION DE GOOGLE

const CLIENT_ID = "418419102767-qgoppan57outvc7jvatk9n7did95g1mo.apps.googleusercontent.com";

const ALCANCE = "https://www.googleapis.com/auth/drive.file openid email profile";

let clienteGoogle;
let tokenGoogle = null;

let archivosSeleccionados = [];


// ELEMENTOS HTML

const botonConectar = document.getElementById("btnConectar");
const estadoConexion = document.getElementById("estadoConexion");

const selectorArchivos = document.getElementById("archivos");
const listaArchivos = document.getElementById("listaArchivos");

const botonSubir = document.getElementById("btnSubir");
const estadoSubida = document.getElementById("estadoSubida");


// INICIAR GOOGLE OAUTH

window.addEventListener("load", function() {

    if (window.google && google.accounts && google.accounts.oauth2) {

        clienteGoogle = google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: ALCANCE,

            callback: function(respuesta) {

                if (respuesta.error) {
                    estadoConexion.textContent = "Error al conectar con Google.";
                    return;
                }

                tokenGoogle = respuesta.access_token;

                estadoConexion.textContent = "Conectado con Google Drive.";

                actualizarBotonSubir();

            }
        });

    } else {

        estadoConexion.textContent = "No se pudo cargar el servicio de Google.";

    }

});


// CONECTAR CON GOOGLE DRIVE

botonConectar.addEventListener("click", function() {

    if (!clienteGoogle) {
        estadoConexion.textContent = "Google todavía está cargando. Intenta nuevamente.";
        return;
    }

    estadoConexion.textContent = "Conectando con Google...";

    clienteGoogle.requestAccessToken();

});


// FORMATEAR EL TAMAÑO DE LOS ARCHIVOS

function convertirTamaño(bytes) {

    if (bytes < 1024) {
        return bytes + " B";
    }

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(2) + " KB";
    }

    if (bytes < 1024 * 1024 * 1024) {
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";

}


// FORMATEAR FECHAS

function convertirFecha(fecha) {

    if (!fecha) {
        return "No disponible";
    }

    return new Date(fecha).toLocaleString("es-BO");

}


// SELECCIONAR ARCHIVOS

selectorArchivos.addEventListener("change", function() {

    archivosSeleccionados = Array.from(selectorArchivos.files);

    mostrarArchivos();

    actualizarBotonSubir();

});


// MOSTRAR INFORMACION DE LOS ARCHIVOS

function mostrarArchivos() {

    listaArchivos.innerHTML = "";

    archivosSeleccionados.forEach(function(archivo, indice) {

        const tarjeta = document.createElement("div");

        tarjeta.style.padding = "12px";
        tarjeta.style.marginBottom = "12px";
        tarjeta.style.background = "#f4f7fb";
        tarjeta.style.borderRadius = "8px";

        const titulo = document.createElement("h3");
        titulo.textContent = archivo.name;

        const tipo = document.createElement("p");
        tipo.textContent = "Formato: " + (archivo.type || "No identificado");

        const tamaño = document.createElement("p");
        tamaño.textContent = "Tamaño: " + convertirTamaño(archivo.size);

        const fecha = document.createElement("p");
        fecha.textContent = "Última modificación: " + convertirFecha(archivo.lastModified);

        const etiquetaNombre = document.createElement("label");
        etiquetaNombre.textContent = "Nombre en Google Drive:";

        const nuevoNombre = document.createElement("input");
        nuevoNombre.type = "text";
        nuevoNombre.value = archivo.name;
        nuevoNombre.style.width = "100%";
        nuevoNombre.style.padding = "8px";
        nuevoNombre.style.marginTop = "6px";

        nuevoNombre.addEventListener("input", function() {

            archivosSeleccionados[indice].nombreDestino = nuevoNombre.value;

        });

        tarjeta.appendChild(titulo);
        tarjeta.appendChild(tipo);
        tarjeta.appendChild(tamaño);
        tarjeta.appendChild(fecha);
        tarjeta.appendChild(etiquetaNombre);
        tarjeta.appendChild(nuevoNombre);

        listaArchivos.appendChild(tarjeta);

    });

}


// ACTUALIZAR ESTADO DEL BOTON

function actualizarBotonSubir() {

    botonSubir.disabled = !(tokenGoogle && archivosSeleccionados.length > 0);

}


// SUBIR ARCHIVOS A GOOGLE DRIVE

botonSubir.addEventListener("click", async function() {

    if (!tokenGoogle || archivosSeleccionados.length === 0) {
        estadoSubida.textContent = "Conecta Google y selecciona archivos.";
        return;
    }

    botonSubir.disabled = true;

    try {

        for (let i = 0; i < archivosSeleccionados.length; i++) {

            const archivo = archivosSeleccionados[i];

            estadoSubida.textContent =
                "Subiendo " + (i + 1) + " de " + archivosSeleccionados.length +
                ": " + archivo.name;

            const nombre = archivo.nombreDestino || archivo.name;

            const metadata = {
                name: nombre
            };

            const boundary = "MyCloudTransferBoundary" + Date.now() + i;

            const contenido = new Blob([

                "--" + boundary + "\r\n" +
                "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
                JSON.stringify(metadata) + "\r\n",

                "--" + boundary + "\r\n" +
                "Content-Type: " + (archivo.type || "application/octet-stream") +
                "\r\n\r\n",

                archivo,

                "\r\n--" + boundary + "--"

            ]);

            const respuesta = await fetch(
                "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",
                {
                    method: "POST",

                    headers: {
                        "Authorization": "Bearer " + tokenGoogle,
                        "Content-Type": "multipart/related; boundary=" + boundary
                    },

                    body: contenido

                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(resultado.error?.message || "Error al subir el archivo.");
            }

        }

        estadoSubida.textContent =
            "¡Todos los archivos se subieron correctamente a Google Drive!";

    } catch (error) {

        estadoSubida.textContent = "Error: " + error.message;

    }

    actualizarBotonSubir();

});

