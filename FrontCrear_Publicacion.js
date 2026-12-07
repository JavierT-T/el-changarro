const selectCategoria = document.getElementById('categoria');
const contenedorAtributos = document.getElementById('contenedor-atributos');
const formulario = document.getElementById('form-publicacion');

// 1. Plantillas HTML por cada categoría
const plantillas = {
  "Ropa y Artesanías": `
    <div class="campo">
      <label>Talla</label>
      <select name="talla" class="dato-dinamico">
        <option value="CH">CH</option>
        <option value="M" selected>M</option>
        <option value="G">G</option>
        <option value="XG">XG</option>
        <option value="Unitalla">Unitalla</option>
      </select>
    </div>
    <div class="campo">
      <label>Color</label>
      <input type="color" name="color" class="dato-dinamico" value="#1e293b">
    </div>
    <div class="campo">
      <label>Marca o Artesano</label>
      <input type="text" name="marca" class="dato-dinamico" placeholder="Marca o taller">
    </div>
    <div class="campo">
      <label>Material</label>
      <select name="material" class="dato-dinamico">
        <option value="Algodón">Algodón</option>
        <option value="Barro">Barro / Cerámica</option>
        <option value="Madera">Madera</option>
        <option value="Piel">Piel / Cuero</option>
      </select>
    </div>
  `,

  "Herramientas y Ferretería": `
    <div class="campo">
      <label>Tipo de herramienta</label>
      <select name="tipo" class="dato-dinamico">
        <option value="Manual">Manual</option>
        <option value="Eléctrica">Eléctrica</option>
        <option value="Inalámbrica">Inalámbrica</option>
        <option value="Medición">Medición</option>
      </select>
    </div>
    <div class="campo">
      <label>Marca</label>
      <input type="text" name="marca" class="dato-dinamico" placeholder="Ej. Truper, DeWalt">
    </div>
    <div class="campo">
      <label>Condición</label>
      <select name="condicion" class="dato-dinamico">
        <option value="Nuevo">Nuevo</option>
        <option value="Seminuevo">Seminuevo</option>
        <option value="Uso rudo">Uso rudo</option>
      </select>
    </div>
    <div class="campo">
      <label>Medida o Voltaje</label>
      <input type="text" name="especificacion" class="dato-dinamico" placeholder="Ej. 110V, 1/2 pulgada">
    </div>
  `,

  "Electrónicos": `
    <div class="campo">
      <label>Marca</label>
      <input type="text" name="marca" class="dato-dinamico" placeholder="Ej. Samsung, Sony">
    </div>
    <div class="campo">
      <label>Modelo</label>
      <input type="text" name="modelo" class="dato-dinamico" placeholder="Ej. Galaxy A54">
    </div>
    <div class="campo">
      <label>Capacidad</label>
      <input type="text" name="capacidad" class="dato-dinamico" placeholder="Ej. 128GB, 8GB RAM">
    </div>
    <div class="campo">
      <label>Estado estético</label>
      <select name="estado" class="dato-dinamico">
        <option value="Nuevo en caja">Nuevo en caja</option>
        <option value="Excelente estado">Excelente estado</option>
        <option value="Detalles de uso">Detalles de uso</option>
      </select>
    </div>
  `,

  
  
};

// 2. Función que dibuja los campos según la categoría elegida
function renderizarCampos() {
  const categoriaActual = selectCategoria.value;
  contenedorAtributos.innerHTML = plantillas[categoriaActual] || '';
}

selectCategoria.addEventListener('change', renderizarCampos);
renderizarCampos(); // Carga los campos iniciales al abrir la página

// 3. Capturar todos los datos al presionar "Publicar"
formulario.addEventListener('submit', async (e) => {
  e.preventDefault();

  const atributosExtra = {};
  document.querySelectorAll('.dato-dinamico').forEach((input) => {
    atributosExtra[input.name] = input.value;
  });

  const payload = {
    titulo: document.getElementById('titulo').value,
    categoria: selectCategoria.value,
    acepta_truequ: document.getElementById('acepta-trueque').checked,
    atributos_dinamicos: atributosExtra
  };

  const respuesta = await fetch('/api/nosql/publicaciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (respuesta.ok) {
    alert('¡Artículo publicado correctamente!');
    formulario.reset();
    renderizarCampos();
  } else {
    alert('Error al guardar el artículo');
  }
});