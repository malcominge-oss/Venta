
/*
 * Capa de datos REST.
 * Conecta la interfaz con el backend Flask.
 */
(() => {
  const resources = new Set([
    "usuarios",
    "alojamientos",
    "destinos",
    "reservas",
    "resenas"
  ]);

  async function request(resource, id = "", method = "GET", body = null) {
    if (!resources.has(resource)) {
      throw new Error("Apartado no válido: " + resource);
    }

    const base = window.APP_CONFIG.API_URL.replace(/\/$/, "");
    const url = `${base}/${resource}${id ? "/" + encodeURIComponent(id) : ""}`;

    let response;

    try {
      response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (error) {
      throw new Error(
        "No se pudo contactar con la API. Comprueba que Python esté iniciado y que API_URL sea correcto."
      );
    }

    const result = response.status === 204
      ? null
      : await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result?.error || `Error HTTP ${response.status}`);
    }

    return result;
  }

  window.DB = {
    list: resource => request(resource),
    create: (resource, data) => request(resource, "", "POST", data),
    update: (resource, id, data) => request(resource, id, "PUT", data),
    remove: (resource, id) => request(resource, id, "DELETE")
  };
})();
