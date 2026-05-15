// ======================================================
// IMPORTACIONES
// ======================================================

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const mysql = require('mysql2/promise');

const app = express();

const PORT = process.env.PORT || 3000;


// ======================================================
// MIDDLEWARE
// ======================================================

app.use(cors());

app.use(bodyParser.json());

app.use(express.static(path.join(__dirname, 'frontend')));


// ======================================================
// CONFIGURACIÓN MYSQL
// ======================================================

const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',

    user: process.env.DB_USER || 'root',

    password: process.env.DB_PASSWORD || '',

    database: process.env.DB_NAME || 'sistema_inventario',

    port: parseInt(process.env.DB_PORT) || 3307,

    waitForConnections: true,

    connectionLimit: 10,

    queueLimit: 0
};


// ======================================================
// POOL DE CONEXIONES
// ======================================================

const pool = mysql.createPool(dbConfig);


// ======================================================
// FUNCIÓN AUXILIAR
// ======================================================

async function obtenerProducto(codigo) {

    const [rows] = await pool.query(
        'SELECT * FROM productos WHERE codigo = ?',
        [codigo]
    );

    return rows[0] || null;
}


// ======================================================
// VALIDACIONES
// ======================================================

function codigoValido(codigo) {
    return /^\d{4}$/.test(codigo);
}


// ======================================================
// RUTA PRINCIPAL
// ======================================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});


// ======================================================
// LOGIN
// ======================================================

app.post('/login', async (req, res) => {

    const { usuario, password } = req.body;

    try {

        if (!usuario || !password) {

            return res.status(400).json({
                success: false,
                message: 'Complete todos los campos'
            });
        }

        const [rows] = await pool.query(
            'SELECT * FROM usuarios WHERE usuario = ? AND password = ?',
            [usuario, password]
        );

        if (rows.length > 0) {

            res.json({
                success: true,
                message: 'Inicio de sesión correcto'
            });

        } else {

            res.status(401).json({
                success: false,
                message: 'Usuario o contraseña incorrectos'
            });
        }

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// LISTAR PRODUCTOS
// ======================================================

app.get('/productos', async (req, res) => {

    try {

        const [rows] = await pool.query(
            'SELECT * FROM productos ORDER BY codigo ASC'
        );

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// BUSCAR PRODUCTO POR CÓDIGO
// ======================================================

app.get('/productos/:codigo', async (req, res) => {

    try {

        const codigo = req.params.codigo;

        if (!codigoValido(codigo)) {

            return res.status(400).json({
                success: false,
                message: 'Código inválido'
            });
        }

        const producto = await obtenerProducto(codigo);

        if (!producto) {

            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }

        res.json(producto);

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// AGREGAR PRODUCTO
// ======================================================

app.post('/productos', async (req, res) => {

    const {
        codigo,
        nombre,
        sabor,
        tipo,
        precio_de_Compra,
        precio_de_Venta,
        presentacion,
        cantidad
    } = req.body;

    try {

        // VALIDACIONES

        if (!codigo || !nombre) {

            return res.status(400).json({
                success: false,
                message: 'Complete los campos obligatorios'
            });
        }

        if (!codigoValido(codigo)) {

            return res.status(400).json({
                success: false,
                message: 'Código inválido'
            });
        }

        const existe = await obtenerProducto(codigo);

        if (existe) {

            return res.status(400).json({
                success: false,
                message: 'El código ya existe'
            });
        }

        await pool.query(

            `INSERT INTO productos 
            (
                codigo,
                nombre,
                sabor,
                tipo,
                precio_de_Compra,
                precio_de_Venta,
                presentacion,
                cantidad
            )
            VALUES (?,?,?,?,?,?,?,?)`,

            [
                codigo,
                nombre,
                sabor,
                tipo,
                precio_de_Compra,
                precio_de_Venta,
                presentacion,
                cantidad
            ]
        );

        res.json({
            success: true,
            message: 'Producto agregado correctamente'
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// ACTUALIZAR PRODUCTO
// ======================================================

app.put('/productos/:codigo', async (req, res) => {

    const codigo = req.params.codigo;

    const {
        nombre,
        sabor,
        tipo,
        precio_de_Compra,
        precio_de_Venta,
        presentacion,
        cantidad
    } = req.body;

    try {

        const [result] = await pool.query(

            `UPDATE productos 
            SET
                nombre = ?,
                sabor = ?,
                tipo = ?,
                precio_de_Compra = ?,
                precio_de_Venta = ?,
                presentacion = ?,
                cantidad = ?
            WHERE codigo = ?`,

            [
                nombre,
                sabor,
                tipo,
                precio_de_Compra,
                precio_de_Venta,
                presentacion,
                cantidad,
                codigo
            ]
        );

        res.json({
            success: result.affectedRows > 0,
            message: 'Producto actualizado correctamente'
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// ELIMINAR PRODUCTO
// ======================================================

app.delete('/productos/:codigo', async (req, res) => {

    try {

        const [result] = await pool.query(
            'DELETE FROM productos WHERE codigo = ?',
            [req.params.codigo]
        );

        res.json({
            success: result.affectedRows > 0,
            message: 'Producto eliminado'
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// REGISTRAR VENTA
// ======================================================

app.post('/ventas', async (req, res) => {

    const { items } = req.body;

    // VALIDAR CARRITO

    if (!items || !Array.isArray(items) || items.length === 0) {

        return res.status(400).json({
            success: false,
            message: 'El carrito está vacío'
        });
    }

    const conn = await pool.getConnection();

    try {

        await conn.beginTransaction();

        for (const item of items) {

            const producto = await obtenerProducto(item.codigo);

            if (!producto) {

                await conn.rollback();

                return res.status(404).json({
                    success: false,
                    message: `Producto ${item.codigo} no existe`
                });
            }

            if (producto.cantidad < item.cantidad) {

                await conn.rollback();

                return res.status(400).json({
                    success: false,
                    message: `Stock insuficiente para ${producto.nombre}`
                });
            }

            // DESCONTAR STOCK

            await conn.query(

                'UPDATE productos SET cantidad = cantidad - ? WHERE codigo = ?',

                [item.cantidad, item.codigo]
            );

            // REGISTRAR VENTA

            await conn.query(

                `INSERT INTO ventas
                (
                    codigo_producto,
                    cantidad_vendida,
                    precio_de_Venta,
                    fecha_venta
                )
                VALUES (?, ?, ?, NOW())`,

                [
                    item.codigo,
                    item.cantidad,
                    item.precio
                ]
            );
        }

        await conn.commit();

        res.json({
            success: true,
            message: 'Venta registrada correctamente'
        });

    } catch (err) {

        await conn.rollback();

        res.status(500).json({
            success: false,
            error: err.message
        });

    } finally {

        conn.release();
    }
});


// ======================================================
// HISTORIAL DE VENTAS
// ======================================================

app.get('/historial-ventas', async (req, res) => {

    try {

        const query = `

            SELECT
                v.fecha_venta,
                p.nombre,
                v.cantidad_vendida,
                v.precio_de_Venta,
                (v.cantidad_vendida * v.precio_de_Venta) AS total

            FROM ventas v

            INNER JOIN productos p
            ON v.codigo_producto = p.codigo

            ORDER BY v.fecha_venta DESC
        `;

        const [rows] = await pool.query(query);

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});


// ======================================================
// INICIAR SERVIDOR
// ======================================================

app.listen(PORT, () => {

    console.log(``);
    console.log(`====================================`);
    console.log(`✅ SERVIDOR EJECUTÁNDOSE`);
    console.log(`🌐 Puerto: ${PORT}`);
    console.log(`====================================`);
    console.log(``);
});