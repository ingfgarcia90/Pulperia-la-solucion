// ======================================================
// VARIABLES GLOBALES
// ======================================================

let productos = [];
let carrito = [];

// FIX: guarda la última venta para imprimir PDF
let ultimaVentaRealizada = [];

// FIX: API dinámica para localhost o producción
const API_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : window.location.origin;


// ======================================================
// VALIDACIONES
// ======================================================

// Valida que el código tenga exactamente 4 dígitos
function esCodigoValido(codigo) {
    return /^\d{4}$/.test(codigo);
}

// Muestra mensajes visuales personalizados
function mostrarMensaje(texto, tipo = "success") {

    const colores = {
        success: "#2e7d32",
        error: "#c62828",
        warning: "#ef6c00"
    };

    return `
        <div style="
            padding:15px;
            border-radius:8px;
            margin-top:10px;
            color:white;
            background:${colores[tipo]};
        ">
            ${texto}
        </div>
    `;
}


// ======================================================
// NAVEGACIÓN ENTRE MÓDULOS
// ======================================================

function mostrarModulo(id) {

    // Oculta todos los módulos
    document.querySelectorAll('.modulo').forEach(modulo => {
        modulo.classList.remove('active');
    });

    // Muestra módulo seleccionado
    const moduloActivo = document.getElementById(id);

    if (moduloActivo) {
        moduloActivo.classList.add('active');
    }

    // Ejecuta funciones automáticas según módulo
    const acciones = {
        moduloInventario: listarProductos,
        moduloHistorial: filtrarVentas
    };

    if (acciones[id]) {
        acciones[id]();
    }
}

// Cerrar sesión
function cerrarSesion() {

    if (confirm("¿Desea cerrar sesión?")) {
        window.location.href = "index.html";
    }
}


// ======================================================
// API HELPERS
// ======================================================

// Obtener datos GET
async function obtenerDatos(endpoint) {

    const response = await fetch(`${API_URL}/${endpoint}`);

    if (!response.ok) {
        throw new Error("Error API");
    }

    return await response.json();
}

// Enviar datos POST, PUT y DELETE
async function enviarDatos(endpoint, metodo, datos = null) {

    const options = {
        method: metodo,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (datos) {
        options.body = JSON.stringify(datos);
    }

    const response = await fetch(`${API_URL}/${endpoint}`, options);

    return await response.json();
}


// ======================================================
// INVENTARIO
// ======================================================

async function listarProductos() {

    try {

        productos = await obtenerDatos('productos');

        const tabla = document.getElementById('tablaProductos');

        tabla.innerHTML = productos.map(p => `
            <tr>
                <td>${p.codigo}</td>
                <td>${p.nombre}</td>
                <td>${p.sabor || '-'}</td>
                <td>${p.tipo || '-'}</td>

                <!-- FIX: corregido undefined -->
                <td>C$ ${parseFloat(p.precio_de_Compra).toFixed(2)}</td>
                <td>C$ ${parseFloat(p.precio_de_Venta).toFixed(2)}</td>

                <td>${p.presentacion || '-'}</td>
                <td>${p.cantidad}</td>
            </tr>
        `).join('');

    } catch (error) {

        alert("Error al cargar inventario");
    }
}


// ======================================================
// BUSCAR PRODUCTO
// ======================================================

async function buscarProducto() {

    const codigo = document.getElementById('codigoBuscar').value.trim();

    const resultado = document.getElementById('resultadoBuscar');

    // Validar código
    if (!esCodigoValido(codigo)) {
        return alert("Código inválido: debe ser 4 dígitos");
    }

    try {

        const p = await obtenerDatos(`productos/${codigo}`);

        resultado.innerHTML = `
            <div style="
                background:#f0f9f4;
                padding:20px;
                border-radius:8px;
                border:1px solid #006B3C;
                margin-top:15px;
            ">
                <h3 style="color:#006B3C;margin-top:0">
                    Producto encontrado
                </h3>

                <p><b>Nombre:</b> ${p.nombre}</p>

                <p><b>Sabor:</b> ${p.sabor || '-'}</p>

                <p><b>Tipo:</b> ${p.tipo || '-'}</p>

                <p><b>Presentación:</b> ${p.presentacion || '-'}</p>

                <!-- FIX: undefined corregido -->
                <p><b>Precio compra:</b> 
                    C$ ${parseFloat(p.precio_de_Compra).toFixed(2)}
                </p>

                <p><b>Precio venta:</b> 
                    C$ ${parseFloat(p.precio_de_Venta).toFixed(2)}
                </p>

                <p><b>Stock:</b> ${p.cantidad}</p>
            </div>
        `;

    } catch (error) {

        resultado.innerHTML = mostrarMensaje(
            "Producto no encontrado",
            "error"
        );
    }
}


// ======================================================
// AGREGAR PRODUCTO
// ======================================================

document.getElementById('formAgregar')?.addEventListener('submit', async function (e) {

    e.preventDefault();

    const producto = {

        codigo: document.getElementById('codigoAgregar').value.trim(),

        nombre: document.getElementById('nombreAgregar').value.trim(),

        sabor: document.getElementById('saborAgregar').value.trim(),

        tipo: document.getElementById('tipoAgregar').value.trim(),

        precio_de_Compra:
            parseFloat(document.getElementById('precioCompraAgregar').value),

        precio_de_Venta:
            parseFloat(document.getElementById('precioVentaAgregar').value),

        presentacion:
            document.getElementById('presentacionAgregar').value.trim(),

        cantidad:
            parseInt(document.getElementById('cantidadAgregar').value)
    };

    // Validaciones
    if (!esCodigoValido(producto.codigo)) {
        return alert("Código inválido: debe ser 4 dígitos");
    }

    try {

        const resultado = await enviarDatos(
            'productos',
            'POST',
            producto
        );

        if (resultado.success) {

            alert("✅ Producto agregado correctamente");

            this.reset();

        } else {

            alert("❌ " + (resultado.message || "Error al agregar"));
        }

    } catch (err) {

        alert("Error de conexión al servidor");
    }
});


// ======================================================
// ACTUALIZAR PRODUCTO
// ======================================================

async function cargarDatosParaActualizar() {

    const codigo =
        document.getElementById('codigoActualizar').value.trim();

    if (!esCodigoValido(codigo)) {
        return alert("Código inválido: debe ser 4 dígitos");
    }

    try {

        const p = await obtenerDatos(`productos/${codigo}`);

        document.getElementById('nuevoNombre').value =
            p.nombre;

        document.getElementById('nuevoSabor').value =
            p.sabor || '';

        document.getElementById('nuevoTipo').value =
            p.tipo || '';

        document.getElementById('nuevoPrecioCompra').value =
            p.precio_de_Compra;

        document.getElementById('nuevoPrecioVenta').value =
            p.precio_de_Venta;

        document.getElementById('nuevaPresentacion').value =
            p.presentacion || '';

        // FIX: ahora muestra stock actual
        document.getElementById('nuevoStock').value =
            p.cantidad;

        const form = document.getElementById('formEdicion');

        form.dataset.producto = JSON.stringify(p);

        form.style.display = 'grid';

    } catch (error) {

        alert("Producto no encontrado");
    }
}

async function guardarCambios() {

    const codigo =
        document.getElementById('codigoActualizar').value.trim();

    const datosActualizados = {

        nombre:
            document.getElementById('nuevoNombre').value.trim(),

        sabor:
            document.getElementById('nuevoSabor').value.trim(),

        tipo:
            document.getElementById('nuevoTipo').value.trim(),

        presentacion:
            document.getElementById('nuevaPresentacion').value.trim(),

        precio_de_Compra:
            parseFloat(document.getElementById('nuevoPrecioCompra').value),

        precio_de_Venta:
            parseFloat(document.getElementById('nuevoPrecioVenta').value),

        // FIX: ahora reemplaza stock correctamente
        cantidad:
            parseInt(document.getElementById('nuevoStock').value)
    };

    try {

        const resultado = await enviarDatos(
            `productos/${codigo}`,
            'PUT',
            datosActualizados
        );

        if (resultado.success) {

            alert("✅ Producto actualizado");

            document.getElementById('formEdicion').style.display = 'none';

            listarProductos();

        } else {

            alert("❌ Error al actualizar");
        }

    } catch (err) {

        alert("Error de conexión al servidor");
    }
}


// ======================================================
// ELIMINAR PRODUCTO
// ======================================================

async function eliminarProducto() {

    const codigo =
        document.getElementById('codigoEliminarInput').value.trim();

    if (!esCodigoValido(codigo)) {
        return alert("Código inválido: debe ser 4 dígitos");
    }

    if (!confirm(
        "¿Seguro que desea eliminar este producto?"
    )) {
        return;
    }

    try {

        const resultado = await enviarDatos(
            `productos/${codigo}`,
            'DELETE'
        );

        if (resultado.success) {

            alert("✅ Producto eliminado");

        } else {

            alert("❌ Producto no encontrado");
        }

    } catch (err) {

        alert("Error de conexión al servidor");
    }
}


// ======================================================
// VENTAS - CARRITO
// ======================================================

async function agregarAlCarrito() {

    const codigo =
        document.getElementById('codigoVentaInput').value.trim();

    const cantidad =
        parseInt(document.getElementById('cantidadVentaInput').value);

    if (!esCodigoValido(codigo)) {
        return alert("Código inválido");
    }

    if (!cantidad || cantidad < 1) {
        return alert("Cantidad inválida");
    }

    try {

        const p = await obtenerDatos(`productos/${codigo}`);

        // Validar stock
        if (p.cantidad < cantidad) {
            return alert(
                `Sin stock suficiente. Disponible: ${p.cantidad}`
            );
        }

        const existente =
            carrito.find(i => i.codigo === p.codigo);

        // Si ya existe en carrito
        if (existente) {

            existente.cantidad += cantidad;

            existente.subtotal =
                existente.precio * existente.cantidad;

        } else {

            carrito.push({

                codigo: p.codigo,

                nombre: p.nombre,

                precio: parseFloat(p.precio_de_Venta),

                cantidad,

                subtotal:
                    parseFloat(p.precio_de_Venta) * cantidad
            });
        }

        actualizarTablaCarrito();

        document.getElementById('codigoVentaInput').value = '';

        document.getElementById('cantidadVentaInput').value = 1;

    } catch (error) {

        alert("Producto no encontrado");
    }
}


// ======================================================
// TABLA CARRITO
// ======================================================

function actualizarTablaCarrito() {

    const tabla = document.getElementById('cuerpoCarrito');

    let total = 0;

    tabla.innerHTML = carrito.map((i, index) => {

        total += i.subtotal;

        return `
            <tr>
                <td>${i.nombre}</td>

                <td>
                    C$ ${parseFloat(i.precio).toFixed(2)}
                </td>

                <td>${i.cantidad}</td>

                <td>
                    C$ ${parseFloat(i.subtotal).toFixed(2)}
                </td>

                <td>
                    <button 
                        class="btn rojo"
                        onclick="quitarDelCarrito(${index})"
                    >
                        X
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    document.getElementById('totalVenta').innerText =
        total.toFixed(2);
}

// Quitar producto
function quitarDelCarrito(index) {

    carrito.splice(index, 1);

    actualizarTablaCarrito();
}


// ======================================================
// CONFIRMAR VENTA
// ======================================================

async function confirmarVenta() {

    if (carrito.length === 0) {
        return alert("El carrito está vacío");
    }

    const total =
        document.getElementById('totalVenta').innerText;

    if (!confirm(`¿Confirmar venta por C$ ${total}?`)) {
        return;
    }

    const items = carrito.map(i => ({
        codigo: i.codigo,
        cantidad: i.cantidad,
        precio: i.precio
    }));

    try {

        const resultado = await enviarDatos(
            'ventas',
            'POST',
            { items }
        );

        if (resultado.success) {

            // FIX: guardar venta antes de limpiar carrito
            ultimaVentaRealizada = [...carrito];

            alert("✅ Venta registrada correctamente");

            document.getElementById(
                'btnImprimirFactura'
            ).style.display = 'inline-block';

            carrito = [];

            actualizarTablaCarrito();

            listarProductos();

        } else {

            alert(
                "❌ " +
                (resultado.message || "Error al registrar venta")
            );
        }

    } catch (err) {

        alert("Error de conexión al servidor");
    }
}


// ======================================================
// IMPRIMIR FACTURA PDF
// ======================================================

function imprimirTicket() {

    if (ultimaVentaRealizada.length === 0) {
        return alert("No hay venta para imprimir");
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();

    doc.setFontSize(18);

    doc.text(
        "Pulpería La Solución",
        105,
        20,
        { align: "center" }
    );

    doc.setFontSize(12);

    doc.text(
        `Fecha: ${new Date().toLocaleString()}`,
        14,
        35
    );

    let y = 50;

    doc.setFontSize(11);

    doc.text("Producto", 14, y);
    doc.text("Cant.", 100, y);
    doc.text("Precio", 130, y);
    doc.text("Subtotal", 165, y);

    y += 8;

    doc.line(14, y, 196, y);

    y += 6;

    let total = 0;

    // FIX: usa última venta y no carrito vacío
    ultimaVentaRealizada.forEach(item => {

        doc.text(
            item.nombre.substring(0, 30),
            14,
            y
        );

        doc.text(
            String(item.cantidad),
            100,
            y
        );

        doc.text(
            `C$ ${parseFloat(item.precio).toFixed(2)}`,
            130,
            y
        );

        doc.text(
            `C$ ${parseFloat(item.subtotal).toFixed(2)}`,
            165,
            y
        );

        total += item.subtotal;

        y += 8;
    });

    y += 5;

    doc.line(14, y, 196, y);

    y += 8;

    doc.setFontSize(13);

    doc.text(
        `TOTAL: C$ ${total.toFixed(2)}`,
        165,
        y,
        { align: "right" }
    );

    doc.save(`factura_${Date.now()}.pdf`);
}


// ======================================================
// HISTORIAL DE VENTAS
// ======================================================

async function filtrarVentas() {

    try {

        const ventas =
            await obtenerDatos('historial-ventas');

        document.getElementById('tablaHistorial').innerHTML =
            ventas.map(v => `
                <tr>

                    <td>
                        ${new Date(v.fecha_venta).toLocaleString()}
                    </td>

                    <td>${v.nombre}</td>

                    <td>${v.cantidad_vendida}</td>

                    <td>
                        C$ ${parseFloat(v.precio_de_Venta).toFixed(2)}
                    </td>

                    <td>
                        C$ ${parseFloat(v.total).toFixed(2)}
                    </td>

                </tr>
            `).join('');

    } catch (error) {

        alert("Error al cargar historial");
    }
}


// ======================================================
// INIT
// ======================================================

window.onload = () => {
    if (!sessionStorage.getItem('usuario')) {
        window.location.href = 'login.html';
        return;
    }
    mostrarModulo('moduloAgregar');
};