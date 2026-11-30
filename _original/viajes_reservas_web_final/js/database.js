/*
 * Capa de datos para la interfaz.
 * Modo local: localStorage (solo demostración en este navegador).
 * Modo API: endpoints REST previstos: GET/POST /recurso, PUT/DELETE /recurso/:id.
 */
(() => {
  const keys = {
    usuarios:"viajes_usuarios",
    alojamientos:"viajes_alojamientos",
    destinos:"viajes_destinos",
    reservas:"viajes_reservas",
    resenas:"viajes_resenas"
  };
  const read = name => JSON.parse(localStorage.getItem(keys[name]) || "[]");
  const write = (name, rows) => localStorage.setItem(keys[name], JSON.stringify(rows));
  async function request(resource, id="", method="GET", body=null) {
    const base = window.APP_CONFIG.API_URL.replace(/\/$/,"");
    const response = await fetch(`${base}/${resource}${id?"/"+encodeURIComponent(id):""}`, {
      method, headers:{"Content-Type":"application/json"},
      body:body ? JSON.stringify(body) : undefined
    });
    const result = response.status===204 ? null : await response.json().catch(()=>null);
    if(!response.ok) throw new Error(result?.error || `Error HTTP ${response.status}`);
    return result;
  }
  window.DB = {
    async list(resource) {
      if(window.APP_CONFIG.DATA_MODE==="api") return request(resource);
      return read(resource);
    },
    async create(resource, data) {
      if(window.APP_CONFIG.DATA_MODE==="api") return request(resource,"","POST",data);
      const rows=read(resource);
      const record={id:crypto.randomUUID(), ...data, _createdAt:new Date().toISOString()};
      rows.unshift(record); write(resource,rows); return record;
    },
    async update(resource,id,data) {
      if(window.APP_CONFIG.DATA_MODE==="api") return request(resource,id,"PUT",data);
      const rows=read(resource), index=rows.findIndex(r=>String(r.id)===String(id));
      if(index<0) throw new Error("No se encontró el registro.");
      rows[index]={...rows[index],...data}; write(resource,rows); return rows[index];
    },
    async remove(resource,id) {
      if(window.APP_CONFIG.DATA_MODE==="api") return request(resource,id,"DELETE");
      write(resource,read(resource).filter(r=>String(r.id)!==String(id))); return true;
    }
  };
})();