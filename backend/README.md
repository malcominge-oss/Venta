# Backend API — Viajes y Reservas

## Requisitos
Python 3.10 o superior. La base Oracle FreeSQL debe tener creadas las tablas:
USUARIOS, ALOJAMIENTOS, DESTINOS, DESTINO_ATRACCIONES, RESERVAS y RESENAS.

## Ejecutar localmente
1. Abre una terminal dentro de `backend`.
2. Crea entorno: `python -m venv .venv`
3. Actívalo (Windows): `.venv\\Scripts\\activate`
4. Instala: `pip install -r requirements.txt`
5. Copia `.env.example` a `.env` y completa los valores de `Schema Connection Details` de FreeSQL.
6. Inicia: `python app.py`
7. Prueba: `http://127.0.0.1:5000/api/health`

No compartas ni subas `.env` a GitHub.

## Publicar
Despliega esta carpeta como servicio Python en un proveedor que permita procesos web salientes a Oracle SQL*Net. Configura las variables del `.env` en el panel de secretos/Environment del proveedor, no en el repositorio. Pon el dominio de GitHub Pages en `CORS_ORIGINS` y cambia `API_URL` en `frontend/js/config.js` a `https://TU-API/api`.

La conexión SQL*Net de FreeSQL usa los datos que aparecen en Schema Connection Details: hostname, port, service name, username y password. No inventes los valores; son específicos de tu esquema.
