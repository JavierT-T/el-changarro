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
                src="${urlImagen}"
                alt="Foto de ${item.nombre || item.titulo || "usuario"}"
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

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(nuevoDoc)
            });
            if (!res.ok) throw new Error("No se pudo guardar");

            await cargarServicios();
            formRegistro.reset();
            if (camposExtra) {
                camposExtra.innerHTML = `
                    <div class="fila-extra">
                        <input type="text" placeholder="Dato (ej. Especialidad)" class="extra-k">
                        <input type="text" placeholder="Valor (ej. Frenos y suspensión)" class="extra-v">
                    </div>
                `;
            }
            window.cerrarModal("modalForm");
        } catch (err) {
            console.error(err);
            alert("Error al guardar en MongoDB. Revisa que el servidor esté corriendo.");
        }
    });
}

cargarServicios();