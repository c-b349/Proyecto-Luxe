const { createPaypalOrder, capturePaypalOrder } = require('../service/paypal.service.js');
const conexion = require('../config/db.js');

async function createOrder(req, res) {
  try {
    const { items, total } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    if (!total || Number(total) <= 0) {
      return res.status(400).json({ error: 'El total es inválido' });
    }

    const order = await createPaypalOrder({ items, total });

    res.status(200).json({ id: order.id, status: order.status });
  } catch (error) {
    console.error('Error en createOrder:', error.message);
    res.status(500).json({ error: 'No se pudo crear la orden', detalle: error.message });
  }
}

async function captureOrder(req, res) {
  try {
    const { orderId, items, total } = req.body; // ← agregar items y total

    if (!orderId) {
      return res.status(400).json({ error: 'orderId es obligatorio' });
    }

    const captureData = await capturePaypalOrder(orderId);

    const unit = captureData.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];

    // ── Guardar en tabla pedidos ──────────────────────────────
    const productosNombres = items && items.length > 0
  ? Object.entries(
      items.reduce((acc, i) => {
        acc[i.name] = (acc[i.name] || 0) + 1;
        return acc;
      }, {})
    ).map(([nombre, cantidad]) => `${nombre} x${cantidad}`).join(', ')
  : 'Sin detalle';

    const precioTotal = Number(total ?? capture?.amount?.value ?? 0);

    await new Promise((resolve, reject) => {
      conexion.query(
        'INSERT INTO pedidos (productos, precio_total) VALUES (?, ?)',
        [productosNombres, precioTotal],
        (err, result) => { if (err) reject(err); else resolve(result); }
      );
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<comprobante>
  <orderId>${captureData.id}</orderId>
  <captureId>${capture?.id ?? ''}</captureId>
  <status>${captureData.status}</status>
  <fecha>${new Date().toISOString()}</fecha>
  <monto>
    <valor>${capture?.amount?.value ?? ''}</valor>
    <moneda>${capture?.amount?.currency_code ?? ''}</moneda>
  </monto>
  <pagador>
    <nombre>${captureData.payer?.name?.given_name ?? ''} ${captureData.payer?.name?.surname ?? ''}</nombre>
    <email>${captureData.payer?.email_address ?? ''}</email>
  </pagador>
</comprobante>`;

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="comprobante-${capture?.id ?? captureData.id}.xml"`);
    res.status(200).send(xml);

  } catch (error) {
    console.error('Error en captureOrder:', error.message);
    res.status(500).json({ error: 'No se pudo capturar la orden', detalle: error.message });
  }
}

module.exports = { createOrder, captureOrder };