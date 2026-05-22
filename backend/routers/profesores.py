from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_conn
from backend.auth import verify_token

router = APIRouter()

@router.get("/")
def list_profesores(q: str = "", token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    query = "SELECT * FROM profesores WHERE activo=1"
    params = []
    if q:
        query += " AND (nombres LIKE ? OR apellidos LIKE ? OR especialidad LIKE ?)"
        params = [f"%{q}%", f"%{q}%", f"%{q}%"]
    query += " ORDER BY apellidos, nombres"
    c.execute(query, params)
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/{pid}")
def get_profesor(pid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM profesores WHERE id=?", (pid,))
    p = c.fetchone()
    if not p:
        raise HTTPException(404, "Profesor no encontrado")
    prof = dict(p)
    c.execute("""SELECT pa.*, au.nombre as aula FROM profesor_aula pa
                 LEFT JOIN aulas au ON au.id=pa.aula_id WHERE pa.profesor_id=?""", (pid,))
    prof["aulas"] = [dict(r) for r in c.fetchall()]
    conn.close()
    return prof

@router.post("/")
def create_profesor(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["nombres","apellidos","cedula","telefono","email","direccion","especialidad","fecha_ingreso","notas"]
    vals = {k: data.get(k) for k in campos}
    try:
        c.execute(f"INSERT INTO profesores ({','.join(vals.keys())}) VALUES ({','.join(['?']*len(vals))})",
                  list(vals.values()))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Profesor registrado"}
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.put("/{pid}")
def update_profesor(pid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["nombres","apellidos","cedula","telefono","email","direccion","especialidad","fecha_ingreso","notas","activo"]
    vals = {k: data[k] for k in campos if k in data}
    sets = ", ".join(f"{k}=?" for k in vals)
    c.execute(f"UPDATE profesores SET {sets} WHERE id=?", list(vals.values()) + [pid])
    conn.commit()
    conn.close()
    return {"mensaje": "Profesor actualizado"}

@router.delete("/{pid}")
def delete_profesor(pid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("UPDATE profesores SET activo=0 WHERE id=?", (pid,))
    conn.commit()
    conn.close()
    return {"mensaje": "Profesor desactivado"}
