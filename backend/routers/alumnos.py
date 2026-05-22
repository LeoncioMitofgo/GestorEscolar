from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from backend.database import get_db_conn
from backend.auth import verify_token
import os, shutil, base64
from datetime import datetime

router = APIRouter()
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data", "uploads")

@router.get("/")
def list_alumnos(q: str = "", activo: int = 1, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    query = "SELECT a.*, m.id as matricula_id, au.nombre as aula_nombre, g.nombre as grado_nombre FROM alumnos a LEFT JOIN matriculas m ON m.alumno_id=a.id AND m.estado='activa' LEFT JOIN aulas au ON au.id=m.aula_id LEFT JOIN grados g ON g.id=au.grado_id WHERE a.activo=?"
    params = [activo]
    if q:
        query += " AND (a.nombres LIKE ? OR a.apellidos LIKE ? OR a.cedula LIKE ?)"
        params += [f"%{q}%", f"%{q}%", f"%{q}%"]
    query += " ORDER BY a.apellidos, a.nombres"
    c.execute(query, params)
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.get("/{aid}")
def get_alumno(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM alumnos WHERE id=?", (aid,))
    a = c.fetchone()
    if not a:
        raise HTTPException(404, "Alumno no encontrado")
    alumno = dict(a)
    # Documentos
    c.execute("SELECT * FROM documentos_alumno WHERE alumno_id=?", (aid,))
    alumno["documentos"] = [dict(d) for d in c.fetchall()]
    # Matrículas con historial
    c.execute("""SELECT m.*, au.nombre as aula, g.nombre as grado, ae.nombre as anio
                 FROM matriculas m
                 LEFT JOIN aulas au ON au.id=m.aula_id
                 LEFT JOIN grados g ON g.id=au.grado_id
                 LEFT JOIN anios_escolares ae ON ae.id=m.anio_escolar_id
                 WHERE m.alumno_id=? ORDER BY m.id DESC""", (aid,))
    alumno["matriculas"] = [dict(m) for m in c.fetchall()]
    conn.close()
    return alumno

@router.post("/")
def create_alumno(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["nombres","apellidos","cedula","fecha_nacimiento","lugar_nacimiento","genero","direccion",
              "telefono","email","foto","tipo_sangre","alergias","condicion_medica",
              "tutor_nombre","tutor_relacion","tutor_cedula","tutor_telefono","tutor_email","tutor_direccion","tutor_trabajo","notas"]
    vals = {k: data.get(k) for k in campos}
    try:
        c.execute(f"INSERT INTO alumnos ({','.join(vals.keys())}) VALUES ({','.join(['?']*len(vals))})",
                  list(vals.values()))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Alumno registrado"}
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.put("/{aid}")
def update_alumno(aid: int, data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    campos = ["nombres","apellidos","cedula","fecha_nacimiento","lugar_nacimiento","genero","direccion",
              "telefono","email","foto","tipo_sangre","alergias","condicion_medica",
              "tutor_nombre","tutor_relacion","tutor_cedula","tutor_telefono","tutor_email","tutor_direccion","tutor_trabajo","notas","activo"]
    vals = {k: data[k] for k in campos if k in data}
    if not vals:
        raise HTTPException(400, "Sin datos")
    sets = ", ".join(f"{k}=?" for k in vals)
    c.execute(f"UPDATE alumnos SET {sets} WHERE id=?", list(vals.values()) + [aid])
    conn.commit()
    conn.close()
    return {"mensaje": "Alumno actualizado"}

@router.post("/{aid}/foto")
async def upload_foto(aid: int, file: UploadFile = File(...), token: dict = Depends(verify_token)):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    ext = file.filename.split(".")[-1]
    filename = f"alumno_{aid}_foto.{ext}"
    path = os.path.join(UPLOAD_DIR, filename)
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("UPDATE alumnos SET foto=? WHERE id=?", (filename, aid))
    conn.commit()
    conn.close()
    return {"foto": filename}

@router.post("/{aid}/documento")
async def add_documento(aid: int, tipo: str = Form(...), file: UploadFile = File(...), token: dict = Depends(verify_token)):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f"doc_{aid}_{tipo}_{datetime.now().strftime('%Y%m%d%H%M%S')}.{file.filename.split('.')[-1]}"
    path = os.path.join(UPLOAD_DIR, filename)
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("INSERT INTO documentos_alumno (alumno_id, tipo, archivo, fecha_entrega) VALUES (?,?,?,?)",
              (aid, tipo, filename, datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    return {"mensaje": "Documento agregado"}

@router.get("/{aid}/historial")
def get_historial(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("""SELECT n.*, m.nombre as materia, ae.nombre as anio
                 FROM notas n
                 LEFT JOIN materias m ON m.id=n.materia_id
                 LEFT JOIN anios_escolares ae ON ae.id=n.anio_escolar_id
                 WHERE n.alumno_id=? ORDER BY ae.nombre, n.trimestre""", (aid,))
    notas = [dict(r) for r in c.fetchall()]
    conn.close()
    return notas

@router.delete("/{aid}")
def delete_alumno(aid: int, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("UPDATE alumnos SET activo=0 WHERE id=?", (aid,))
    conn.commit()
    conn.close()
    return {"mensaje": "Alumno desactivado"}
