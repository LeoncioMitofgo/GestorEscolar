from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_conn
from backend.auth import verify_token

router = APIRouter()

@router.get("/")
def list_circulares(token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("""SELECT ci.*, u.nombre as autor FROM circulares ci
                 LEFT JOIN usuarios u ON u.id=ci.creado_por
                 ORDER BY ci.fecha DESC""")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/{cid}")
def get_circular(cid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM circulares WHERE id=?", (cid,))
    row = c.fetchone()
    conn.close()
    if not row:
        raise HTTPException(404, "No encontrado")
    return dict(row)

@router.post("/")
def create_circular(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("INSERT INTO circulares (titulo, tipo, contenido, destinatarios, fecha, creado_por) VALUES (?,?,?,?,?,?)",
              (data["titulo"], data.get("tipo","circular"), data.get("contenido",""),
               data.get("destinatarios","Todos"), data.get("fecha"), token["id"]))
    conn.commit()
    nid = c.lastrowid
    conn.close()
    return {"id": nid, "mensaje": "Circular creada"}

@router.put("/{cid}")
def update_circular(cid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["titulo","tipo","contenido","destinatarios","fecha"]
    vals = {k: data[k] for k in campos if k in data}
    sets = ", ".join(f"{k}=?" for k in vals)
    c.execute(f"UPDATE circulares SET {sets} WHERE id=?", list(vals.values()) + [cid])
    conn.commit()
    conn.close()
    return {"mensaje": "Actualizado"}

@router.delete("/{cid}")
def delete_circular(cid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("DELETE FROM circulares WHERE id=?", (cid,))
    conn.commit()
    conn.close()
    return {"mensaje": "Eliminado"}
