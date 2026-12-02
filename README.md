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

## Despliegue en Vercel

Importa este repositorio desde tu cuenta de Vercel. El archivo `vercel.json` configura la publicación de la carpeta `dist` como sitio estático.

| Ajuste | Valor |
| --- | --- |
| Framework Preset | Other |
| Root Directory | Raíz del repositorio (`./`) |
| Build Command | Vacío; sin compilación |
| Install Command | Vacío; sin instalación |
| Output Directory | `dist` |
| Variables de entorno | Ninguna para este simulador |

Selecciona la rama `main` y pulsa Deploy. El simulador usa navegación con fragmentos (`#organizador`, `#administracion`, etc.), por lo que no requiere reglas adicionales de rutas.

El despliegue conserva las funciones de demostración descritas arriba: datos locales al navegador, pagos simulados y asistente de ventas basado en reglas.

## Producción futura

Integrar autenticación y permisos de servidor, base de datos transaccional, cupos con reservas y vencimiento, pasarela y confirmación verificable de pagos, idempotencia de notificaciones, comprobación de códigos contra el servidor, correo transaccional y agente de IA conectado a herramientas autorizadas. El prototipo representa el flujo y no debe usarse para vender ni validar entradas reales.
