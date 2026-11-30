(() => {
  const $=id=>document.getElementById(id);
  const schemas={
    usuarios:{
      title:"Usuarios", columns:[["id","ID"],["nombre","Nombre"],["apellidos","Apellidos"],["correo","Correo electrónico"],["telefono","Teléfono"],["fecha_registro","Fecha de registro"]],
      fields:[["nombre","Nombre","text",true],["apellidos","Apellidos","text",true],["correo","Correo electrónico","email",true],["telefono","Teléfono","tel",false,"opcional"],["fecha_registro","Fecha de registro","date",false,"AAAA-MM-DD; vacío = hoy"]]
    },
    alojamientos:{
      title:"Alojamiento", columns:[["id","ID"],["titulo","Título"],["precio_noche","Precio por noche"],["num_huespedes","Máx. de huéspedes"],["ubicacion","Ubicación"]],
      fields:[["titulo","Título","text",true],["precio_noche","Precio por noche","number",true,"Importe por noche"],["num_huespedes","Máx. de huéspedes","number",true,"Número entero"],["ubicacion_ciudad","Ciudad","text",true],["ubicacion_estado","Estado","text",true],["ubicacion_pais","País","text",true]]
    },
    destinos:{
      title:"Destinos", columns:[["id","ID"],["nombre","Nombre"],["pais","País"],["estado","Estado"],["atracciones","Atracciones principales"]],
      fields:[["nombre","Nombre","text",true],["pais","País","text",true],["estado","Estado","text",true],["atraccion1","Atracción principal 1","text",false],["atraccion2","Atracción principal 2","text",false],["atraccion3","Atracción principal 3","text",false]]
    },
    reservas:{
      title:"Reservas", columns:[["id","ID"],["id_alojamiento","ID alojamiento"],["id_usuario","ID usuario"],["fechas_estancia","Fechas de estancia"],["huespedes_registrados","Huéspedes registrados"],["costo_total","Costo total"],["estado_reserva","Estado de reserva"]],
      fields:[["id_alojamiento","ID del alojamiento","select",true,"alojamientos"],["id_usuario","ID del usuario","select",true,"usuarios"],["fecha_inicio","Fecha de entrada","date",true],["fecha_fin","Fecha de salida","date",true],["huespedes_registrados","Huéspedes registrados","text",true,"Cantidad o detalle de huéspedes"],["costo_total","Costo total","number",true],["estado_reserva","Estado de reserva","select",true,["Pendiente","Confirmada","Cancelada","Completada"]]]
    },
    resenas:{
      title:"Reseñas", columns:[["id","ID"],["id_alojamiento","ID alojamiento"],["id_usuario","ID usuario"],["calificacion_general","Calificación general"],["detalle_calificacion","Detalle de calificación"],["fecha","Fecha"]],
      fields:[["id_alojamiento","ID del alojamiento","select",true,"alojamientos"],["id_usuario","ID del usuario","select",true,"usuarios"],["calificacion_general","Calificación general","number",true,"0 a 5"],["detalle1","Detalle de calificación 1","number",true,"0 a 5"],["detalle2","Detalle de calificación 2","number",true,"0 a 5"],["fecha","Fecha","date",false]]
    }
  };
  let current="usuarios", selectedId=null, toastTimer;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const showToast=msg=>{ $("toast").textContent=msg; $("toast").classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2400); };
  const today=()=>new Date().toISOString().slice(0,10);
  function displayValue(row,key){
    let v=row[key];
    if(key==="ubicacion") return Array.isArray(v)?v.join(", "):v||"";
    if(key==="atracciones") return Array.isArray(v)?v.join(" · "):v||"";
    if(key==="fechas_estancia") return v||"";
    if(key==="detalle_calificacion") return Array.isArray(v)?v.join(" / "):v||"";
    if(key==="precio_noche"||key==="costo_total") return v==null?"":`$${Number(v).toFixed(2)}`;
    return v??"";
  }
  async function switchTab(name){
    current=name; selectedId=null;
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.collection===name));
    $("searchInput").value=""; clearForm(false); await render();
  }
  async function render(){
    const schema=schemas[current], all=await DB.list(current), q=$("searchInput").value.trim().toLowerCase();
    const rows=all.filter(row=>!q||Object.entries(row).some(([k,v])=>displayValue(row,k).toLowerCase().includes(q)));
    $("recordCount").textContent=`${rows.length} registro(s) en Viajes_Reservas.${schema.title}`;
    $("tableHead").innerHTML=`<tr>${schema.columns.map(c=>`<th>${esc(c[1])}</th>`).join("")}</tr>`;
    $("tableBody").innerHTML=rows.map(row=>`<tr data-id="${esc(row.id)}" class="${String(row.id)===String(selectedId)?"selected":""}">${schema.columns.map(([key])=>`<td>${esc(displayValue(row,key))}</td>`).join("")}</tr>`).join("");
    $("emptyState").hidden=rows.length>0;
    $("recordsTable").hidden=rows.length===0;
  }
  async function makeField(field,record){
    const [key,label,type,required,hint]=field;
    let value=record?.[key]??"";
    if(key==="ubicacion_ciudad")value=record?.ubicacion?.[0]??"";
    if(key==="ubicacion_estado")value=record?.ubicacion?.[1]??"";
    if(key==="ubicacion_pais")value=record?.ubicacion?.[2]??"";
    if(key==="atraccion1")value=record?.atracciones?.[0]??"";
    if(key==="atraccion2")value=record?.atracciones?.[1]??"";
    if(key==="atraccion3")value=record?.atracciones?.[2]??"";
    if(key==="fecha_inicio")value=record?.fechas_estancia?.split(" / ")[0]??"";
    if(key==="fecha_fin")value=record?.fechas_estancia?.split(" / ")[1]??"";
    if(key==="detalle1")value=record?.detalle_calificacion?.[0]??"";
    if(key==="detalle2")value=record?.detalle_calificacion?.[1]??"";
    let control="";
    if(type==="select" && Array.isArray(hint)){
      control=`<select name="${key}" ${required?"required":""}><option value="">Selecciona...</option>${hint.map(v=>`<option ${String(value)===v?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
    } else if(type==="select"){
      const related=await DB.list(hint);
      control=`<select name="${key}" ${required?"required":""}><option value="">Selecciona un registro...</option>${related.map(r=>`<option value="${esc(r.id)}" ${String(value)===String(r.id)?"selected":""}>${esc(r.id)} — ${esc(r.nombre||r.titulo||"Registro")}</option>`).join("")}</select>`;
    } else {
      const minmax=key.includes("calificacion")||key.startsWith("detalle")?'min="0" max="5" step="0.1"':(type==="number"?'min="0" step="0.01"':"");
      control=`<input name="${key}" type="${type}" value="${esc(value)}" ${required?"required":""} ${minmax}>`;
    }
    return `<div class="field"><label for="field_${key}">${esc(label)}${required?" *":""}</label><div><${"span"} class="field-control">${control.replace("<input ",`<input id="field_${key}" `).replace("<select ",`<select id="field_${key}" `)}</${"span"}>${hint&&!Array.isArray(hint)?`<small>${esc(hint)}</small>`:""}</div></div>`;
  }
  async function renderForm(record=null){
    const schema=schemas[current];
    $("formFields").innerHTML=(await Promise.all(schema.fields.map(f=>makeField(f,record)))).join("");
    $("recordId").textContent=record?`ID: ${record.id}`:"ID: nuevo registro";
    $("deleteBtn").disabled=!record;
    $("formHint").textContent=record?"Registro seleccionado. Modifica los campos y guarda los cambios.":"Completa los campos para crear un registro.";
  }
  function clearForm(show=true){selectedId=null;renderForm();if(show)showToast("Formulario limpio");}
  async function selectedRecord(id){const rows=await DB.list(current);return rows.find(r=>String(r.id)===String(id));}
  async function formData(){
    const data=Object.fromEntries(new FormData($("recordForm")).entries());
    if(current==="usuarios"&&!data.fecha_registro)data.fecha_registro=today();
    if(current==="alojamientos"){
      data.precio_noche=Number(data.precio_noche);data.num_huespedes=Number(data.num_huespedes);
      data.ubicacion=[data.ubicacion_ciudad,data.ubicacion_estado,data.ubicacion_pais];delete data.ubicacion_ciudad;delete data.ubicacion_estado;delete data.ubicacion_pais;
    }
    if(current==="destinos")data.atracciones=[data.atraccion1,data.atraccion2,data.atraccion3].filter(Boolean),["atraccion1","atraccion2","atraccion3"].forEach(k=>delete data[k]);
    if(current==="reservas"){data.costo_total=Number(data.costo_total);data.fechas_estancia=`${data.fecha_inicio} / ${data.fecha_fin}`;delete data.fecha_inicio;delete data.fecha_fin;}
    if(current==="resenas"){data.calificacion_general=Number(data.calificacion_general);data.detalle_calificacion=[Number(data.detalle1),Number(data.detalle2)];delete data.detalle1;delete data.detalle2;if(!data.fecha)data.fecha=today();}
    return data;
  }
  $("tabs").addEventListener("click",e=>{const b=e.target.closest("[data-collection]");if(b)switchTab(b.dataset.collection)});
  $("searchInput").addEventListener("input",render);
  $("refreshBtn").addEventListener("click",()=>{render();showToast("Registros actualizados")});
  $("tableBody").addEventListener("click",async e=>{const tr=e.target.closest("tr[data-id]");if(!tr)return;selectedId=tr.dataset.id;const row=await selectedRecord(selectedId);await renderForm(row);await render();});
  $("newBtn").addEventListener("click",()=>{clearForm(false);showToast("Listo para crear un registro nuevo")});
  $("clearBtn").addEventListener("click",()=>clearForm());
  $("deleteBtn").addEventListener("click",async()=>{if(!selectedId)return;if(!confirm("¿Deseas eliminar este registro?"))return;try{await DB.remove(current,selectedId);clearForm(false);await render();showToast("Registro eliminado");}catch(e){showToast(e.message)}});
  $("recordForm").addEventListener("submit",async e=>{
    e.preventDefault();
    try{
      const data=await formData();
      if(current==="reservas"&&data.fecha_fin<data.fecha_inicio)throw new Error("La fecha de salida no puede ser anterior a la entrada.");
      if(selectedId)await DB.update(current,selectedId,data);else await DB.create(current,data);
      const wasEdit=Boolean(selectedId);selectedId=null;await render();await renderForm();showToast(wasEdit?"Cambios guardados":"Registro creado correctamente");
    }catch(err){showToast(err.message||"No fue posible guardar el registro");}
  });
  $("connectionStatus").textContent=window.APP_CONFIG.DATA_MODE==="api"?"Conexión mediante API":"Modo demostración · almacenamiento local";
  switchTab("usuarios");
})();