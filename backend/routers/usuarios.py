from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from backend.database import get_db_conn
from backend.auth import hash_password, create_token, verify_token, require_admin

router = APIRouter()

class LoginRequest(BaseModel):
    username: str
    password: str

class UsuarioCreate(BaseModel):
    nombre: str
    username: str
    password: str
    rol: str

@router.post("/login")
def login(data: LoginRequest):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM usuarios WHERE username=? AND activo=1", (data.username,))
    user = c.fetchone()
    conn.close()
    if not user or user["password"] != hash_password(data.password):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    token = create_token({"id": user["id"], "nombre": user["nombre"], "rol": user["rol"], "username": user["username"]})
    return {"token": token, "nombre": user["nombre"], "rol": user["rol"]}

@router.get("/me")
def get_me(token: dict = Depends(verify_token)):
    return token

@router.get("/")
def list_usuarios(token: dict = Depends(require_admin)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("SELECT id, nombre, username, rol, activo, creado_en FROM usuarios")
    users = [dict(r) for r in c.fetchall()]
    conn.close()
    return users

@router.post("/")
def create_usuario(data: UsuarioCreate, token: dict = Depends(require_admin)):
    conn = get_db_conn()
    c = conn.cursor()
    try:
        c.execute("INSERT INTO usuarios (nombre, username, password, rol) VALUES (?,?,?,?)",
                  (data.nombre, data.username, hash_password(data.password), data.rol))
        conn.commit()
        return {"id": c.lastrowid, "mensaje": "Usuario creado"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        conn.close()

@router.put("/{uid}/password")
def change_password(uid: int, data: dict, token: dict = Depends(require_admin)):
    conn = get_db_conn()
    c = conn.cursor()
    c.execute("UPDATE usuarios SET password=? WHERE id=?", (hash_password(data["password"]), uid))
    conn.commit()
    conn.close()
    return {"mensaje": "Contraseña actualizada"}
