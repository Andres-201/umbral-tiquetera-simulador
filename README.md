# Umbral · Simulador de tiquetera

Prototipo navegable en español para una tiquetera de múltiples organizadores con comisión por venta. El nombre Umbral y todos los eventos, compradores, cantidades y precios son de demostración.

Incluye catálogo con filtros; compra de prueba; entradas QR descargables; vistas de organizador, administrador y control de ingreso; creación de eventos; comisión general y por organizador; anulación de pedidos; exportaciones CSV; y un asistente de ventas basado en reglas claramente identificado como simulación.

Los datos se guardan en localStorage en el navegador. El selector de vistas representa perfiles, sin autenticación ni aislamiento de seguridad reales. No hay cobros, reembolsos, envío de correos ni llamadas a una API de IA. La validación del ingreso acepta un código de demostración o un código pegado desde la entrada; no activa una cámara.

La comisión de muestra es 5 %, configurable y descontada del importe del organizador. El costo de la pasarela está sin configurar y el neto mostrado es anterior a ese costo. Los pedidos conservan su comisión original aunque se cambie la configuración.

## Ejecución

Sitio estático sin instalación de dependencias. Con Python instalado, ejecuta desde la raíz del repositorio:

```bash
python -m http.server 8080 --directory dist
```

Abre `http://localhost:8080` en tu navegador. Para ejecutar las seis pruebas del modelo de datos con Node.js:

```bash
node --test tests/model.test.cjs
```

## Producción futura

Integrar autenticación y permisos de servidor, base de datos transaccional, cupos con reservas y vencimiento, pasarela y confirmación verificable de pagos, idempotencia de notificaciones, comprobación de códigos contra el servidor, correo transaccional y agente de IA conectado a herramientas autorizadas. El prototipo representa el flujo y no debe usarse para vender ni validar entradas reales.
