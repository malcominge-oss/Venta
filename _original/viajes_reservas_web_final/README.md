# Viajes y Reservas — página web

Esta es una página web independiente creada tomando como referencia las capturas del programa Python y la estructura de colecciones MongoDB compartida.

## Apartados y campos

### Usuarios
- ID (generado automáticamente en modo demostración)
- Nombre
- Apellidos
- Correo electrónico
- Teléfono (opcional)
- Fecha de registro

**Nota:** no se compartió el validador JSON de la colección Usuarios. Los campos de esta sección se tomaron de la captura de la interfaz Python.

### Alojamiento
- ID
- Título
- Precio por noche
- Número máximo de huéspedes
- Ubicación: ciudad, estado y país (se guarda como arreglo de tres valores en el modelo de demostración).

### Destinos
- ID
- Nombre
- País
- Estado
- Tres atracciones principales (se guardan como arreglo).

### Reservas
- ID
- ID de alojamiento (referencia)
- ID de usuario (referencia)
- Fechas de estancia (entrada y salida; se presentan juntas)
- Huéspedes registrados
- Costo total
- Estado de reserva

### Reseñas
- ID
- ID de alojamiento (referencia)
- ID de usuario (referencia)
- Calificación general
- Dos valores de detalle de calificación
- Fecha

## Funciones
- Cambiar entre los cinco apartados.
- Consultar registros en tablas.
- Buscar por texto.
- Seleccionar una fila para cargar sus datos en el formulario.
- Crear, actualizar, eliminar y limpiar registros.
- Generar ID automáticamente en modo demostración.
- Seleccionar IDs existentes de usuarios y alojamientos en Reservas y Reseñas.

## Ejecutar y publicar
No requiere instalación. Abre `index.html` en un navegador para probarlo. Para publicarlo, sube la carpeta completa al repositorio y activa GitHub Pages desde Settings → Pages → Deploy from a branch → `main` → `/ (root)`.

## Persistencia y conexión futura
En esta versión los datos se guardan en `localStorage` del navegador. Eso sirve para probar las funciones, pero **no es una base de datos compartida ni una base de datos relacional**.

La capa `js/database.js` aísla las operaciones de datos. Cuando se cree un backend/API, se puede cambiar `DATA_MODE` a `"api"` en `js/config.js` y adaptar las rutas y los nombres de campos a la API.

GitHub Pages solo sirve archivos estáticos. Para usar una base relacional real, el backend/API y la base de datos se alojarán en un servidor externo. No coloques credenciales SQL en archivos JavaScript públicos.

## Estructura
- `index.html`: estructura de la aplicación.
- `css/styles.css`: diseño adaptable.
- `js/config.js`: modo de datos.
- `js/database.js`: funciones de consulta, creación, actualización y eliminación.
- `js/app.js`: navegación, formularios, tablas y reglas de cada apartado.
