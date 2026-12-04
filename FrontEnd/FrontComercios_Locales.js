const API_URL = "http://localhost:3000/api/nosql/servicios";
let registros = [];

const grid = document.getElementById("gridComercios");
const buscador = document.getElementById("inputBuscar");
const modalForm = document.getElementById("modalForm");
const modalInfo = document.getElementById("modalInfo");
const formRegistro = document.getElementById("formRegistro");
const btnAbrirForm = document.getElementById("btnAbrirForm");
const camposExtra = document.getElementById("camposExtra");

const ICONO_USUARIO_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 21a8 8 0 0 0-16 0"></path>
        <circle cx="12" cy="7" r="4"></circle>
    </svg>
`;

function crearSvgUsuario() {
    const temp = document.createElement("div");
    temp.innerHTML = ICONO_USUARIO_SVG.trim();
    return temp.firstElementChild;
}

function escaparAtributo(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function renderAvatar(item) {
    const extras = item.extras && typeof item.extras === "object" ? item.extras : {};
    const urlImagen = (
        item.imagen ||
        item.foto ||
        item.imagenUrl ||
        extras.imagen ||
        extras.foto ||
        ""
    ).toString().trim();

    if (urlImagen) {
        return `
            <img
                src="${escaparAtributo(urlImagen)}"
                alt="Foto de ${escaparAtributo(item.nombre || item.titulo || "usuario")}"
                class="avatar-foto"
                onerror="this.replaceWith(crearSvgUsuario())"
            >
        `;
    }

    return ICONO_USUARIO_SVG;
}

function mostrarMensaje(texto) {
    if (!grid) return;
    grid.innerHTML = `<p style="color:#64748b; padding:1rem 0;">${texto}</p>`;
}

async function cargarServicios() {
    mostrarMensaje("Cargando desde MongoDB...");
    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("Respuesta no válida del servidor");
        registros = await res.json();
        pintarTarjetas(registros);
    } catch (err) {
        console.error(err);
        mostrarMensaje("No se pudo conectar con el servidor (revisa que tu backend esté encendido).");
    }
}

function pintarTarjetas(lista) {
    if (!grid) return;

    if (!lista.length) {
        mostrarMensaje("No hay registros en MongoDB todavía.");
        return;
    }

    grid.innerHTML = "";

    lista.forEach((item) => {
        const nombre = item.nombre || item.titulo || "Sin nombre";
        const promo = item.promocion || "Sin promoción";
        const ubicacion = item.ubicacion || item.modalidad || "";
        const horario = item.horario || item.descripcion || "";

        const card = document.createElement("div");
        card.className = "shop-card";
        card.innerHTML = `
            <div class="card-top-actions">
                <button
                    type="button"
                    class="btn-circle-action btn-edit-circle"
                    title="Editar comercio"
                    aria-label="Editar comercio"
                    onclick="abrirEditar('${item._id}')"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 20h9"></path>
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
                    </svg>
                </button>
                <button
                    type="button"
                    class="btn-circle-action btn-delete-circle"
                    title="Eliminar comercio"
                    aria-label="Eliminar comercio"
                    onclick="eliminarComercio('${item._id}')"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3 6h18"></path>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
                        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                </button>
            </div>
            <div class="shop-header">
                <div class="shop-avatar">${renderAvatar(item)}</div>
                <div class="shop-title-info">
                    <h3>${nombre}</h3>
                    <span class="promo-tag">🏷️ ${promo}</span>
                </div>
            </div>
            <hr class="card-divider">
            <div class="shop-details">
                ${ubicacion ? `<p>📍 ${ubicacion}</p>` : ""}
                ${horario ? `<p>🕒 ${horario}</p>` : ""}
            </div>
            <button type="button" class="btn-shop btn-shop-action" onclick="verInfo('${item._id}')">
                Ver Promoción
            </button>
        `;
        grid.appendChild(card);
    });
}

function resetearFormularioModal() {
    const inputId = document.getElementById("idEditando");
    const tituloModal = document.getElementById("tituloModalForm");
    const btnGuardar = document.getElementById("btnGuardarForm");

    if (inputId) inputId.value = "";
    if (tituloModal) tituloModal.textContent = "Agregar Registro";
    if (btnGuardar) btnGuardar.textContent = "Guardar";

    formRegistro.reset();

    if (camposExtra) {
        camposExtra.innerHTML = `
            <div class="fila-extra">
                <input type="text" placeholder="Dato (ej. Especialidad)" class="extra-k">
                <input type="text" placeholder="Valor (ej. Frenos y suspensión)" class="extra-v">
            </div>
        `;
    }
}

window.abrirEditar = function(id) {
    const item = registros.find((r) => r._id === id);
    if (!item || !modalForm) return;

    const inputId = document.getElementById("idEditando");
    const tituloModal = document.getElementById("tituloModalForm");
    const btnGuardar = document.getElementById("btnGuardarForm");

    if (inputId) inputId.value = item._id;
    if (tituloModal) tituloModal.textContent = "Editar Registro";
    if (btnGuardar) btnGuardar.textContent = "Actualizar";

    document.getElementById("nombreReg").value = item.nombre || item.titulo || "";
    document.getElementById("promoReg").value = item.promocion || "";
    document.getElementById("ubicacionReg").value = item.ubicacion || item.modalidad || "";
    document.getElementById("horarioReg").value = item.horario || item.descripcion || "";

    const extrasObj = item.extras && typeof item.extras === "object" ? { ...item.extras } : {};
    const imgActual = item.imagen || item.foto || item.imagenUrl || extrasObj.imagen || extrasObj.foto || "";
    document.getElementById("imagenReg").value = imgActual;

    delete extrasObj.imagen;
    delete extrasObj.foto;

    const entries = Object.entries(extrasObj);
    if (camposExtra) {
        if (entries.length) {
            camposExtra.innerHTML = entries
                .map(([k, v]) => `
                    <div class="fila-extra">
                        <input type="text" placeholder="Dato" class="extra-k" value="${escaparAtributo(k)}">
                        <input type="text" placeholder="Valor" class="extra-v" value="${escaparAtributo(v)}">
                    </div>
                `)
                .join("");
        } else {
            camposExtra.innerHTML = `
                <div class="fila-extra">
                    <input type="text" placeholder="Dato (ej. Especialidad)" class="extra-k">
                    <input type="text" placeholder="Valor (ej. Frenos y suspensión)" class="extra-v">
                </div>
            `;
        }
    }

    modalForm.classList.add("active");
};

window.eliminarComercio = async function(id) {
    const item = registros.find((r) => r._id === id);
    const nombre = item?.nombre || item?.titulo || "este comercio";

    const confirmar = confirm(`¿Seguro que deseas eliminar "${nombre}"?`);
    if (!confirmar) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });
        if (!res.ok) throw new Error("No se pudo eliminar");
        await cargarServicios();
    } catch (err) {
        console.error(err);
        alert("Error al eliminar el comercio en MongoDB.");
    }
};

window.verInfo = function(id) {
    const item = registros.find((r) => r._id === id);
    if (!item || !modalInfo) return;

    const nombre = item.nombre || item.titulo || "Detalle";
    const ubicacion = item.ubicacion || item.modalidad || "";
    const horario = item.horario || item.descripcion || "";

    document.getElementById("infoTitulo").textContent = nombre;

    const extrasObj = item.extras && typeof item.extras === "object" ? item.extras : {};
    const extrasEntries = Object.entries(extrasObj);
    const extrasHtml = extrasEntries.length
        ? extrasEntries.map(([k, v]) => `<p><strong>${k}:</strong> ${v}</p>`).join("")
        : "<p>Sin datos adicionales.</p>";

    document.getElementById("infoCuerpo").innerHTML = `
        <p><span class="promo-tag">🏷️ ${item.promocion || "Sin promoción"}</span></p>
        ${ubicacion ? `<p class="info-line">📍 ${ubicacion}</p>` : ""}
        ${horario ? `<p class="info-line">🕒 ${horario}</p>` : ""}
        <div class="detalle-caja">${extrasHtml}</div>
    `;

    modalInfo.classList.add("active");
};

window.cerrarModal = function(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("active");
};

window.agregarCampoExtra = function() {
    if (!camposExtra) return;
    const fila = document.createElement("div");
    fila.className = "fila-extra";
    fila.innerHTML = `
        <input type="text" placeholder="Dato" class="extra-k">
        <input type="text" placeholder="Valor" class="extra-v">
    `;
    camposExtra.appendChild(fila);
};

if (btnAbrirForm && modalForm) {
    btnAbrirForm.addEventListener("click", () => {
        resetearFormularioModal();
        modalForm.classList.add("active");
    });
}

[modalForm, modalInfo].forEach((overlay) => {
    if (!overlay) return;
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.remove("active");
    });
});

if (buscador) {
    buscador.addEventListener("input", (e) => {
        const q = e.target.value.toLowerCase().trim();
        const filtrados = registros.filter((r) => {
            const texto = [
                r.nombre,
                r.titulo,
                r.promocion,
                r.ubicacion,
                r.modalidad,
                r.horario,
                r.descripcion
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return texto.includes(q);
        });
        pintarTarjetas(filtrados);
    });
}

if (formRegistro) {
    formRegistro.addEventListener("submit", async (e) => {
        e.preventDefault();

        const extras = {};
        document.querySelectorAll("#camposExtra .fila-extra").forEach((f) => {
            const k = f.querySelector(".extra-k")?.value.trim();
            const v = f.querySelector(".extra-v")?.value.trim();
            if (k && v) extras[k] = v;
        });

        const imagen = document.getElementById("imagenReg")?.value.trim() || "";

        const nuevoDoc = {
            nombre: document.getElementById("nombreReg").value.trim(),
            promocion: document.getElementById("promoReg").value.trim(),
            ubicacion: document.getElementById("ubicacionReg").value.trim(),
            horario: document.getElementById("horarioReg").value.trim(),
            ...(imagen ? { imagen } : {}),
            extras
        };

        const idEditando = document.getElementById("idEditando")?.value.trim();
        const urlPeticion = idEditando ? `${API_URL}/${idEditando}` : API_URL;
        const metodoPeticion = idEditando ? "PUT" : "POST";

        try {
            const res = await fetch(urlPeticion, {
                method: metodoPeticion,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(nuevoDoc)
            });
            if (!res.ok) throw new Error("No se pudo guardar");

            await cargarServicios();
            resetearFormularioModal();
            window.cerrarModal("modalForm");
        } catch (err) {
            console.error(err);
            alert("Error al guardar en MongoDB. Revisa que el servidor esté corriendo.");
        }
    });
}

cargarServicios();