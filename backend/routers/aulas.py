from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_conn
from backend.auth import verify_token

router = APIRouter()

@router.get("/")
def list_aulas(token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("""SELECT au.*, g.nombre as grado, n.nombre as nivel, ae.nombre as anio,
                 COUNT(m.id) as total_alumnos
                 FROM aulas au
                 LEFT JOIN grados g ON g.id=au.grado_id
                 LEFT JOIN niveles n ON n.id=g.nivel_id
                 LEFT JOIN anios_escolares ae ON ae.id=au.anio_escolar_id
                 LEFT JOIN matriculas m ON m.aula_id=au.id AND m.estado='activa'
                 GROUP BY au.id ORDER BY n.nombre, g.nombre, au.nombre""")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/grados")
def list_grados(token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT g.*, n.nombre as nivel FROM grados g LEFT JOIN niveles n ON n.id=g.nivel_id ORDER BY n.id, g.id")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/niveles")
def list_niveles(token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM niveles ORDER BY id")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/anios")
def list_anios(token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM anios_escolares ORDER BY id DESC")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/{aid}/alumnos")
def get_alumnos_aula(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("""SELECT a.id, a.nombres, a.apellidos, a.cedula, a.foto, m.tipo, m.estado
                 FROM alumnos a
                 JOIN matriculas m ON m.alumno_id=a.id
                 WHERE m.aula_id=? AND m.estado='activa'
                 ORDER BY a.apellidos, a.nombres""", (aid,))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.post("/")
def create_aula(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    try:
        c.execute("INSERT INTO aulas (nombre, codigo, capacidad, grado_id, anio_escolar_id) VALUES (?,?,?,?,?)",
                  (data["nombre"], data.get("codigo","").upper(), data.get("capacidad", 30), data.get("grado_id"), data.get("anio_escolar_id")))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Aula creada"}
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.put("/{aid}")
def update_aula(aid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["nombre","codigo","capacidad","grado_id","anio_escolar_id"]
    vals = {k: data[k] for k in campos if k in data}
    sets = ", ".join(f"{k}=?" for k in vals)
    c.execute(f"UPDATE aulas SET {sets} WHERE id=?", list(vals.values()) + [aid])
    conn.commit()
    conn.close()
    return {"mensaje": "Aula actualizada"}
@router.delete("/{aid}")
def delete_aula(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("DELETE FROM aulas WHERE id=?", (aid,))
    conn.commit()
    conn.close()
    return {"mensaje": "Aula eliminada"}

@router.post("/anios-crear")
def create_anio(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    try:
        c.execute("INSERT INTO anios_escolares (nombre, fecha_inicio, fecha_fin, activo) VALUES (?,?,?,0)",
                  (data["nombre"], data.get("fecha_inicio"), data.get("fecha_fin")))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Año creado"}
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.put("/anios/{aid}/activar")
def activar_anio(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("UPDATE anios_escolares SET activo=0")
    c.execute("UPDATE anios_escolares SET activo=1 WHERE id=?", (aid,))
    conn.commit()
    conn.close()
    return {"mensaje": "Año activado"}
