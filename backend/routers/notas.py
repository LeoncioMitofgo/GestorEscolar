from fastapi import APIRouter, Depends, HTTPException
from backend.database import get_db_conn
from backend.auth import verify_token
from typing import List, Optional
from pydantic import BaseModel

router = APIRouter()

@router.get("/materias")
def list_materias(grado_id: int = None, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    if grado_id:
        c.execute("SELECT m.*, p.nombres||' '||p.apellidos as profesor FROM materias m LEFT JOIN profesores p ON p.id=m.profesor_id WHERE m.grado_id=?", (grado_id,))
    else:
        c.execute("SELECT m.*, p.nombres||' '||p.apellidos as profesor, g.nombre as grado FROM materias m LEFT JOIN profesores p ON p.id=m.profesor_id LEFT JOIN grados g ON g.id=m.grado_id ORDER BY g.nombre, m.nombre")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows

@router.post("/materias")
def create_materia(data: dict, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    try:
        c.execute("INSERT INTO materias (nombre, grado_id, profesor_id) VALUES (?,?,?)",
                  (data["nombre"], data.get("grado_id"), data.get("profesor_id")))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Materia creada"}
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        conn.close()

@router.get("/aula/{aula_id}")
def get_notas_aula(aula_id: int, materia_id: int, anio_id: int = None, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    if not anio_id:
        c.execute("SELECT id FROM anios_escolares WHERE activo=1")
        r = c.fetchone()
        anio_id = r["id"] if r else 1
    # Get all students in aula
    c.execute("""SELECT a.id, a.nombres, a.apellidos
                 FROM alumnos a JOIN matriculas m ON m.alumno_id=a.id
                 WHERE m.aula_id=? AND m.estado='activa'
                 ORDER BY a.apellidos, a.nombres""", (aula_id,))
    alumnos = [dict(r) for r in c.fetchall()]
    # Get their notas for this materia
    c.execute("""SELECT alumno_id, trimestre, nota, recuperacion
                 FROM notas WHERE materia_id=? AND anio_escolar_id=?
                 AND alumno_id IN (
                     SELECT alumno_id FROM matriculas WHERE aula_id=? AND estado='activa'
                 )""", (materia_id, anio_id, aula_id))
    notas_raw = c.fetchall()
    conn.close()
    # Build map: alumno_id -> {t1, t2, t3, recuperacion}
    notas_map = {}
    for n in notas_raw:
        aid = n["alumno_id"]
        if aid not in notas_map:
            notas_map[aid] = {"t1": None, "t2": None, "t3": None, "recuperacion": None}
        notas_map[aid][f"t{n['trimestre']}"] = n["nota"]
        if n["recuperacion"] is not None:
            notas_map[aid]["recuperacion"] = n["recuperacion"]
    # Merge
    for a in alumnos:
        a.update(notas_map.get(a["id"], {"t1": None, "t2": None, "t3": None, "recuperacion": None}))
    return alumnos

class NotaItem(BaseModel):
    alumno_id: int
    materia_id: int
    anio_escolar_id: int
    trimestre: int
    nota: Optional[float] = None
    recuperacion: Optional[float] = None

@router.post("/batch")
def save_notas_batch(data: List[NotaItem], token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    for item in data:
        c.execute("""SELECT id FROM notas 
                     WHERE alumno_id=? AND materia_id=? AND anio_escolar_id=? AND trimestre=?""",
                  (item.alumno_id, item.materia_id, item.anio_escolar_id, item.trimestre))
        existing = c.fetchone()
        if existing:
            c.execute("UPDATE notas SET nota=?, recuperacion=? WHERE id=?",
                      (item.nota, item.recuperacion, existing["id"]))
        else:
            c.execute("""INSERT INTO notas 
                         (alumno_id, materia_id, anio_escolar_id, trimestre, nota, recuperacion)
                         VALUES (?,?,?,?,?,?)""",
                      (item.alumno_id, item.materia_id, item.anio_escolar_id, 
                       item.trimestre, item.nota, item.recuperacion))
    conn.commit()
    conn.close()
    return {"mensaje": f"{len(data)} notas guardadas"}
@router.get("/boletin/{alumno_id}")
def get_boletin(alumno_id: int, anio_id: int = None, token: dict = Depends(verify_token)):
    conn = get_db_conn()
    c = conn.cursor()
    if not anio_id:
        c.execute("SELECT id FROM anios_escolares WHERE activo=1")
        r = c.fetchone()
        anio_id = r["id"] if r else 1
    c.execute("""SELECT n.trimestre, n.nota, n.recuperacion, m.nombre as materia, m.id as materia_id
                 FROM notas n LEFT JOIN materias m ON m.id=n.materia_id
                 WHERE n.alumno_id=? AND n.anio_escolar_id=?
                 ORDER BY m.nombre, n.trimestre""", (alumno_id, anio_id))
    notas = [dict(r) for r in c.fetchall()]
    c.execute("SELECT nombres||' '||apellidos as nombre_completo, cedula, foto FROM alumnos WHERE id=?", (alumno_id,))
    alumno = dict(c.fetchone() or {})
    c.execute("""SELECT au.nombre as aula, g.nombre as grado, ae.nombre as anio
                 FROM matriculas m JOIN aulas au ON au.id=m.aula_id
                 JOIN grados g ON g.id=au.grado_id JOIN anios_escolares ae ON ae.id=m.anio_escolar_id
                 WHERE m.alumno_id=? AND m.anio_escolar_id=? AND m.estado='activa'""", (alumno_id, anio_id))
    aula_info = dict(c.fetchone() or {})
    conn.close()
    return {"alumno": alumno, "aula_info": aula_info, "notas": notas}