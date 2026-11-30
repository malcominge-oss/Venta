# Viajes y Reservas conectado a Oracle FreeSQL

Este paquete conserva el sitio original y añade un backend Python/Flask para comunicarlo con las seis tablas Oracle.

- `frontend/`: sitio estático que se publica en GitHub Pages.
- `backend/`: API Flask que conecta a Oracle FreeSQL usando `python-oracledb`.
- `backend/.env.example`: plantilla de variables de conexión; no contiene credenciales reales.

## Lo que falta completar con los datos de tu cuenta
En FreeSQL abre **Schema Connection Details** y copia hostname, port, service name y username a las variables de entorno del backend. Genera/usa la contraseña de SQL*Net allí. No compartas la contraseña por el chat ni la escribas en el JavaScript.

La API está implementada para los campos de las tablas que creamos. No he podido probar la conexión contra tu esquema porque no tengo los valores privados de conexión.
