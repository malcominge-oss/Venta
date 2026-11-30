import os
from datetime import datetime
from decimal import Decimal

import oracledb
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

load_dotenv()
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": os.getenv("CORS_ORIGINS", "*").split(",")}})

def db_connect():
    required = ["ORACLE_USER", "ORACLE_PASSWORD", "ORACLE_HOST", "ORACLE_PORT", "ORACLE_SERVICE"]
    missing = [key for key in required if not os.getenv(key)]
    if missing:
        raise RuntimeError("Faltan variables de entorno: " + ", ".join(missing))
    # FreeSQL muestra protocolo TCPS; usarlo explícitamente en el DSN.
    protocol = os.getenv("ORACLE_PROTOCOL", "tcps").lower()
    dsn = (
        f"{protocol}://{os.environ['ORACLE_HOST']}:"
        f"{int(os.environ['ORACLE_PORT'])}/{os.environ['ORACLE_SERVICE']}"
    )
    return oracledb.connect(
        user=os.environ["ORACLE_USER"],
        password=os.environ["ORACLE_PASSWORD"],
        dsn=dsn
    )

def rows_as_dicts(cursor):
    names = [d[0].lower() for d in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]

def json_value(v):
    if isinstance(v, (datetime,)):
        return v.strftime("%Y-%m-%d")
    if isinstance(v, Decimal):
        return float(v)
    return v

def clean(rows):
    return [{k: json_value(v) for k, v in row.items()} for row in rows]

def get_rows(resource):
    with db_connect() as conn:
        cur = conn.cursor()
        if resource == "usuarios":
            cur.execute("""SELECT id_usuario AS id, nombre, apellidos, correo, telefono,
                           TO_CHAR(fecha_registro,'YYYY-MM-DD') AS fecha_registro
                           FROM usuarios ORDER BY id_usuario DESC""")
            return clean(rows_as_dicts(cur))
        if resource == "alojamientos":
            cur.execute("""SELECT id_alojamiento AS id, titulo, precio_noche, num_huespedes,
                           ciudad, estado, pais FROM alojamientos ORDER BY id_alojamiento DESC""")
            out = clean(rows_as_dicts(cur))
            for r in out:
                r["ubicacion"] = [r.pop("ciudad"), r.pop("estado"), r.pop("pais")]
            return out
        if resource == "destinos":
            cur.execute("""SELECT id_destino AS id, nombre, pais, estado
                           FROM destinos ORDER BY id_destino DESC""")
            destinos = clean(rows_as_dicts(cur))
            cur.execute("""SELECT destino_id, nombre_atraccion
                           FROM destino_atracciones ORDER BY destino_id, orden""")
            attractions = {}
            for destino_id, name in cur.fetchall():
                attractions.setdefault(int(destino_id), []).append(name)
            for d in destinos:
                d["atracciones"] = attractions.get(int(d["id"]), [])
            return destinos
        if resource == "reservas":
            cur.execute("""SELECT id_reserva AS id, alojamiento_id AS id_alojamiento,
                           usuario_id AS id_usuario,
                           TO_CHAR(fecha_inicio,'YYYY-MM-DD') AS fecha_inicio,
                           TO_CHAR(fecha_fin,'YYYY-MM-DD') AS fecha_fin,
                           huespedes_registrados, costo_total, estado_reserva
                           FROM reservas ORDER BY id_reserva DESC""")
            out = clean(rows_as_dicts(cur))
            for r in out:
                r["fechas_estancia"] = f'{r.pop("fecha_inicio")} / {r.pop("fecha_fin")}'
                r["id_alojamiento"] = str(r["id_alojamiento"])
                r["id_usuario"] = str(r["id_usuario"])
            return out
        if resource == "resenas":
            cur.execute("""SELECT id_resena AS id, alojamiento_id AS id_alojamiento,
                           usuario_id AS id_usuario, calificacion_general,
                           detalle_calificacion_1, detalle_calificacion_2,
                           TO_CHAR(fecha,'YYYY-MM-DD') AS fecha
                           FROM resenas ORDER BY id_resena DESC""")
            out = clean(rows_as_dicts(cur))
            for r in out:
                r["detalle_calificacion"] = [r.pop("detalle_calificacion_1"), r.pop("detalle_calificacion_2")]
                r["id_alojamiento"] = str(r["id_alojamiento"])
                r["id_usuario"] = str(r["id_usuario"])
            return out
    raise ValueError("Recurso no válido")

def as_date(value):
    return datetime.strptime(value, "%Y-%m-%d").date()

def insert_returning(cur, sql, params, id_column):
    new_id = cur.var(oracledb.NUMBER)
    cur.execute(sql + f" RETURNING {id_column} INTO :out_id", {**params, "out_id": new_id})
    return int(new_id.getvalue()[0])

def create_row(resource, data):
    with db_connect() as conn:
        cur = conn.cursor()
        if resource == "usuarios":
            rid = insert_returning(cur, """INSERT INTO usuarios
                (nombre, apellidos, correo, telefono, fecha_registro)
                VALUES (:nombre,:apellidos,:correo,:telefono,NVL(TO_DATE(:fecha_registro,'YYYY-MM-DD'),SYSDATE))""",
                {"nombre":data["nombre"],"apellidos":data["apellidos"],"correo":data["correo"],
                 "telefono":data.get("telefono") or None,"fecha_registro":data.get("fecha_registro") or None}, "id_usuario")
        elif resource == "alojamientos":
            loc = data.get("ubicacion", ["","",""])
            rid = insert_returning(cur, """INSERT INTO alojamientos
                (titulo,precio_noche,num_huespedes,ciudad,estado,pais)
                VALUES (:titulo,:precio_noche,:num_huespedes,:ciudad,:estado,:pais)""",
                {"titulo":data["titulo"],"precio_noche":data["precio_noche"],"num_huespedes":data["num_huespedes"],
                 "ciudad":loc[0],"estado":loc[1],"pais":loc[2]}, "id_alojamiento")
        elif resource == "destinos":
            rid = insert_returning(cur, """INSERT INTO destinos (nombre,pais,estado)
                VALUES (:nombre,:pais,:estado)""",
                {"nombre":data["nombre"],"pais":data["pais"],"estado":data["estado"]}, "id_destino")
            for i, name in enumerate(data.get("atracciones", [])[:3], start=1):
                cur.execute("""INSERT INTO destino_atracciones (destino_id,nombre_atraccion,orden)
                               VALUES (:destino_id,:nombre,:orden)""",
                            {"destino_id":rid,"nombre":name,"orden":i})
        elif resource == "reservas":
            dates = data["fechas_estancia"].split(" / ")
            rid = insert_returning(cur, """INSERT INTO reservas
                (alojamiento_id,usuario_id,fecha_inicio,fecha_fin,huespedes_registrados,costo_total,estado_reserva)
                VALUES (:alojamiento_id,:usuario_id,TO_DATE(:fecha_inicio,'YYYY-MM-DD'),
                        TO_DATE(:fecha_fin,'YYYY-MM-DD'),:huespedes,:costo,:estado)""",
                {"alojamiento_id":int(data["id_alojamiento"]),"usuario_id":int(data["id_usuario"]),
                 "fecha_inicio":dates[0],"fecha_fin":dates[1],"huespedes":data["huespedes_registrados"],
                 "costo":data["costo_total"],"estado":data["estado_reserva"]}, "id_reserva")
        elif resource == "resenas":
            det = data.get("detalle_calificacion", [0,0])
            rid = insert_returning(cur, """INSERT INTO resenas
                (alojamiento_id,usuario_id,calificacion_general,detalle_calificacion_1,detalle_calificacion_2,fecha)
                VALUES (:alojamiento_id,:usuario_id,:general,:d1,:d2,NVL(TO_DATE(:fecha,'YYYY-MM-DD'),SYSDATE))""",
                {"alojamiento_id":int(data["id_alojamiento"]),"usuario_id":int(data["id_usuario"]),
                 "general":data["calificacion_general"],"d1":det[0],"d2":det[1],"fecha":data.get("fecha") or None}, "id_resena")
        else:
            raise ValueError("Recurso no válido")
        conn.commit()
        return rid

def update_row(resource, rid, data):
    with db_connect() as conn:
        cur = conn.cursor()
        if resource == "usuarios":
            cur.execute("""UPDATE usuarios SET nombre=:nombre, apellidos=:apellidos, correo=:correo,
                telefono=:telefono, fecha_registro=TO_DATE(:fecha,'YYYY-MM-DD') WHERE id_usuario=:id""",
                {"nombre":data["nombre"],"apellidos":data["apellidos"],"correo":data["correo"],
                 "telefono":data.get("telefono") or None,"fecha":data["fecha_registro"],"id":rid})
        elif resource == "alojamientos":
            loc=data.get("ubicacion",["","",""])
            cur.execute("""UPDATE alojamientos SET titulo=:titulo,precio_noche=:precio,num_huespedes=:huespedes,
                ciudad=:ciudad,estado=:estado,pais=:pais WHERE id_alojamiento=:id""",
                {"titulo":data["titulo"],"precio":data["precio_noche"],"huespedes":data["num_huespedes"],
                 "ciudad":loc[0],"estado":loc[1],"pais":loc[2],"id":rid})
        elif resource == "destinos":
            cur.execute("UPDATE destinos SET nombre=:nombre,pais=:pais,estado=:estado WHERE id_destino=:id",
                        {"nombre":data["nombre"],"pais":data["pais"],"estado":data["estado"],"id":rid})
            cur.execute("DELETE FROM destino_atracciones WHERE destino_id=:id", {"id":rid})
            for i,name in enumerate(data.get("atracciones",[])[:3],start=1):
                cur.execute("""INSERT INTO destino_atracciones (destino_id,nombre_atraccion,orden)
                               VALUES (:id,:nombre,:orden)""", {"id":rid,"nombre":name,"orden":i})
        elif resource == "reservas":
            dates=data["fechas_estancia"].split(" / ")
            cur.execute("""UPDATE reservas SET alojamiento_id=:alojamiento,usuario_id=:usuario,
                fecha_inicio=TO_DATE(:inicio,'YYYY-MM-DD'),fecha_fin=TO_DATE(:fin,'YYYY-MM-DD'),
                huespedes_registrados=:huespedes,costo_total=:costo,estado_reserva=:estado
                WHERE id_reserva=:id""",
                {"alojamiento":int(data["id_alojamiento"]),"usuario":int(data["id_usuario"]),
                 "inicio":dates[0],"fin":dates[1],"huespedes":data["huespedes_registrados"],
                 "costo":data["costo_total"],"estado":data["estado_reserva"],"id":rid})
        elif resource == "resenas":
            det=data.get("detalle_calificacion",[0,0])
            cur.execute("""UPDATE resenas SET alojamiento_id=:alojamiento,usuario_id=:usuario,
                calificacion_general=:general,detalle_calificacion_1=:d1,detalle_calificacion_2=:d2,
                fecha=TO_DATE(:fecha,'YYYY-MM-DD') WHERE id_resena=:id""",
                {"alojamiento":int(data["id_alojamiento"]),"usuario":int(data["id_usuario"]),
                 "general":data["calificacion_general"],"d1":det[0],"d2":det[1],
                 "fecha":data["fecha"],"id":rid})
        else:
            raise ValueError("Recurso no válido")
        if cur.rowcount == 0:
            raise LookupError("No se encontró el registro.")
        conn.commit()

def delete_row(resource, rid):
    tables = {"usuarios":("usuarios","id_usuario"),"alojamientos":("alojamientos","id_alojamiento"),
              "destinos":("destinos","id_destino"),"reservas":("reservas","id_reserva"),
              "resenas":("resenas","id_resena")}
    if resource not in tables: raise ValueError("Recurso no válido")
    table, pk = tables[resource]
    with db_connect() as conn:
        cur=conn.cursor()
        cur.execute(f"DELETE FROM {table} WHERE {pk}=:id", {"id":rid})
        if cur.rowcount == 0: raise LookupError("No se encontró el registro.")
        conn.commit()

@app.get("/api/health")
def health():
    try:
        with db_connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 'conectado' FROM dual")
                return jsonify({"ok": True, "database": cur.fetchone()[0]})
    except Exception as exc:
        return jsonify({"ok": False, "error": str(exc)}), 503

@app.route("/api/<resource>", methods=["GET","POST"])
def collection(resource):
    try:
        if request.method == "GET":
            return jsonify(get_rows(resource))
        rid = create_row(resource, request.get_json(force=True))
        return jsonify({"id":rid}), 201
    except Exception as exc:
        app.logger.exception("Error en operación de colección")
        return jsonify({"error": str(exc)}), 400

@app.route("/api/<resource>/<int:rid>", methods=["PUT","DELETE"])
def item(resource, rid):
    try:
        if request.method == "PUT":
            update_row(resource, rid, request.get_json(force=True))
            return jsonify({"ok":True,"id":rid})
        delete_row(resource, rid)
        return "", 204
    except LookupError as exc:
        return jsonify({"error":str(exc)}),404
    except Exception as exc:
        app.logger.exception("Error en operación de registro")
        return jsonify({"error":str(exc)}),400

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
