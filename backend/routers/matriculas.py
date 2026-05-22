from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_conn
from backend.auth import verify_token

router = APIRouter()

def generar_carnet(matricula_id: int, codigo_aula: str, prefijo: str = "SA") -> str:
    codigo = (codigo_aula or "XX").upper().replace(" ", "")
    numero = str(matricula_id).zfill(4)
    return f"{prefijo}-{codigo}-{numero}"

@router.get("/")
def list_matriculas(anio_id: int = None, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    if not anio_id:
        c.execute("SELECT id FROM anios_escolares WHERE activo=1")
        r = c.fetchone()
        anio_id = r["id"] if r else 1
    c.execute("""SELECT m.*, a.nombres||' '||a.apellidos as alumno, a.cedula,
                 au.nombre as aula, au.codigo as codigo_aula,
                 g.nombre as grado, ae.nombre as anio
                 FROM matriculas m
                 JOIN alumnos a ON a.id=m.alumno_id
                 LEFT JOIN aulas au ON au.id=m.aula_id
                 LEFT JOIN grados g ON g.id=au.grado_id
                 LEFT JOIN anios_escolares ae ON ae.id=m.anio_escolar_id
                 WHERE m.anio_escolar_id=? ORDER BY a.apellidos""", (anio_id,))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.post("/")
def create_matricula(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    if not data.get("anio_escolar_id"):
        c.execute("SELECT id FROM anios_escolares WHERE activo=1")
        r = c.fetchone()
        data["anio_escolar_id"] = r["id"] if r else 1
    c.execute("SELECT id FROM matriculas WHERE alumno_id=? AND anio_escolar_id=? AND estado='activa'",
              (data["alumno_id"], data["anio_escolar_id"]))
    if c.fetchone():
        raise HTTPException(400, "El alumno ya está matriculado en este año escolar")
    try:
        c.execute("""INSERT INTO matriculas (alumno_id, aula_id, anio_escolar_id, tipo, monto_total, monto_pagado, observaciones)
                     VALUES (?,?,?,?,?,?,?)""",
                  (data["alumno_id"], data.get("aula_id"), data["anio_escolar_id"],
                   data.get("tipo","total"), data.get("monto_total",0),
                   data.get("monto_pagado",0), data.get("observaciones")))
        conn.commit()
        matricula_id = c.lastrowid
        # Generar carnet
        codigo_aula = None
        if data.get("aula_id"):
            c.execute("SELECT codigo FROM aulas WHERE id=?", (data["aula_id"],))
            row = c.fetchone()
            codigo_aula = row["codigo"] if row else None
        carnet = generar_carnet(matricula_id, codigo_aula or f"A{data.get('aula_id','0')}")
        c.execute("UPDATE matriculas SET numero_carnet=? WHERE id=?", (carnet, matricula_id))
        conn.commit()
        return {"id": matricula_id, "numero_carnet": carnet, "mensaje": "Matrícula registrada"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.put("/{mid}")
def update_matricula(mid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["aula_id","tipo","monto_total","monto_pagado","estado","observaciones"]
    vals = {k: data[k] for k in campos if k in data}
    sets = ", ".join(f"{k}=?" for k in vals)
    c.execute(f"UPDATE matriculas SET {sets} WHERE id=?", list(vals.values()) + [mid])
    conn.commit()
    conn.close()
    return {"mensaje": "Matrícula actualizada"}

@router.get("/{mid}/pagos")
def get_pagos(mid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("""SELECT p.*, u.nombre as registrado_por_nombre
                 FROM pagos_matricula p LEFT JOIN usuarios u ON u.id=p.registrado_por
                 WHERE p.matricula_id=? ORDER BY p.fecha_pago DESC""", (mid,))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.post("/{mid}/pago")
def add_pago(mid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("INSERT INTO pagos_matricula (matricula_id, monto, descripcion, registrado_por) VALUES (?,?,?,?)",
              (mid, data["monto"], data.get("descripcion",""), token["id"]))
    c.execute("UPDATE matriculas SET monto_pagado = monto_pagado + ? WHERE id=?", (data["monto"], mid))
    conn.commit()
    conn.close()
    return {"mensaje": "Pago registrado"}