import sqlite3
import os
import sys
import hashlib
from datetime import datetime

def _base_dir():
    if os.environ.get('SANTO_ANGEL_BASE'):
        return os.environ['SANTO_ANGEL_BASE']
    if getattr(sys, 'frozen', False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DB_PATH = os.path.join(_base_dir(), "data", "santo_angel.db")

def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
    finally:
        conn.close()

def get_db_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    c = conn.cursor()

    # Usuarios
    c.execute('''CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        rol TEXT NOT NULL CHECK(rol IN ('administrador','secretaria')),
        activo INTEGER DEFAULT 1,
        creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    # Año escolar
    c.execute('''CREATE TABLE IF NOT EXISTS anios_escolares (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        fecha_inicio TEXT,
        fecha_fin TEXT,
        activo INTEGER DEFAULT 0
    )''')

    # Niveles educativos
    c.execute('''CREATE TABLE IF NOT EXISTS niveles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        descripcion TEXT
    )''')

    # Grados
    c.execute('''CREATE TABLE IF NOT EXISTS grados (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        nivel_id INTEGER,
        FOREIGN KEY (nivel_id) REFERENCES niveles(id)
    )''')

    # Aulas
    c.execute('''CREATE TABLE IF NOT EXISTS aulas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        capacidad INTEGER DEFAULT 30,
        grado_id INTEGER,
        anio_escolar_id INTEGER,
        FOREIGN KEY (grado_id) REFERENCES grados(id),
        FOREIGN KEY (anio_escolar_id) REFERENCES anios_escolares(id)
    )''')

    # Profesores
    c.execute('''CREATE TABLE IF NOT EXISTS profesores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL,
        cedula TEXT UNIQUE,
        telefono TEXT,
        email TEXT,
        direccion TEXT,
        especialidad TEXT,
        fecha_ingreso TEXT,
        activo INTEGER DEFAULT 1,
        notas TEXT,
        creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    # Asignación profesor-aula
    c.execute('''CREATE TABLE IF NOT EXISTS profesor_aula (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profesor_id INTEGER,
        aula_id INTEGER,
        materia TEXT,
        FOREIGN KEY (profesor_id) REFERENCES profesores(id),
        FOREIGN KEY (aula_id) REFERENCES aulas(id)
    )''')

    # Alumnos
    c.execute('''CREATE TABLE IF NOT EXISTS alumnos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL,
        cedula TEXT,
        fecha_nacimiento TEXT,
        lugar_nacimiento TEXT,
        genero TEXT,
        direccion TEXT,
        telefono TEXT,
        email TEXT,
        foto TEXT,
        tipo_sangre TEXT,
        alergias TEXT,
        condicion_medica TEXT,
        tutor_nombre TEXT,
        tutor_relacion TEXT,
        tutor_cedula TEXT,
        tutor_telefono TEXT,
        tutor_email TEXT,
        tutor_direccion TEXT,
        tutor_trabajo TEXT,
        activo INTEGER DEFAULT 1,
        notas TEXT,
        creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    )''')

    # Documentos del alumno
    c.execute('''CREATE TABLE IF NOT EXISTS documentos_alumno (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alumno_id INTEGER,
        tipo TEXT NOT NULL,
        archivo TEXT,
        fecha_entrega TEXT,
        FOREIGN KEY (alumno_id) REFERENCES alumnos(id)
    )''')

    # Matrículas
    c.execute('''CREATE TABLE IF NOT EXISTS matriculas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alumno_id INTEGER,
        aula_id INTEGER,
        anio_escolar_id INTEGER,
        tipo TEXT DEFAULT 'total' CHECK(tipo IN ('total','parcial')),
        fecha_matricula TEXT DEFAULT CURRENT_DATE,
        monto_total REAL DEFAULT 0,
        monto_pagado REAL DEFAULT 0,
        estado TEXT DEFAULT 'activa' CHECK(estado IN ('activa','retirada','trasladada')),
        observaciones TEXT,
        FOREIGN KEY (alumno_id) REFERENCES alumnos(id),
        FOREIGN KEY (aula_id) REFERENCES aulas(id),
        FOREIGN KEY (anio_escolar_id) REFERENCES anios_escolares(id)
    )''')

    # Pagos de matrícula
    c.execute('''CREATE TABLE IF NOT EXISTS pagos_matricula (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        matricula_id INTEGER,
        fecha_pago TEXT DEFAULT CURRENT_DATE,
        monto REAL NOT NULL,
        descripcion TEXT,
        registrado_por INTEGER,
        FOREIGN KEY (matricula_id) REFERENCES matriculas(id),
        FOREIGN KEY (registrado_por) REFERENCES usuarios(id)
    )''')

    # Materias
    c.execute('''CREATE TABLE IF NOT EXISTS materias (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        grado_id INTEGER,
        profesor_id INTEGER,
        FOREIGN KEY (grado_id) REFERENCES grados(id),
        FOREIGN KEY (profesor_id) REFERENCES profesores(id)
    )''')

    # Notas
    c.execute('''CREATE TABLE IF NOT EXISTS notas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alumno_id INTEGER,
        materia_id INTEGER,
        anio_escolar_id INTEGER,
        trimestre INTEGER CHECK(trimestre IN (1,2,3)),
        nota REAL,
        recuperacion REAL,
        observaciones TEXT,
        FOREIGN KEY (alumno_id) REFERENCES alumnos(id),
        FOREIGN KEY (materia_id) REFERENCES materias(id),
        FOREIGN KEY (anio_escolar_id) REFERENCES anios_escolares(id)
    )''')

    # Migraciones — agregar columnas nuevas a tablas existentes sin romper datos
    migraciones = [
        "ALTER TABLE notas ADD COLUMN recuperacion REAL",
        "ALTER TABLE aulas ADD COLUMN codigo TEXT",
        "ALTER TABLE matriculas ADD COLUMN numero_carnet TEXT",
    ]
    for sql in migraciones:
        try:
            c.execute(sql)
            conn.commit()
        except:
            pass  # La columna ya existe, ignorar

    # Circulares y anuncios
    c.execute('''CREATE TABLE IF NOT EXISTS circulares (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        tipo TEXT DEFAULT 'circular' CHECK(tipo IN ('circular','anuncio','comunicado')),
        contenido TEXT,
        destinatarios TEXT,
        fecha TEXT DEFAULT CURRENT_DATE,
        creado_por INTEGER,
        FOREIGN KEY (creado_por) REFERENCES usuarios(id)
    )''')

    conn.commit()

    # Insertar datos iniciales si no existen
    c.execute("SELECT COUNT(*) FROM usuarios")
    if c.fetchone()[0] == 0:
        c.execute("INSERT INTO usuarios (nombre, username, password, rol) VALUES (?,?,?,?)",
                  ("Administrador", "admin", hash_password("admin123"), "administrador"))
        c.execute("INSERT INTO usuarios (nombre, username, password, rol) VALUES (?,?,?,?)",
                  ("Secretaria", "secretaria", hash_password("secretaria123"), "secretaria"))

    c.execute("SELECT COUNT(*) FROM anios_escolares")
    if c.fetchone()[0] == 0:
        c.execute("INSERT INTO anios_escolares (nombre, fecha_inicio, fecha_fin, activo) VALUES (?,?,?,?)",
                  ("2024-2025", "2024-09-01", "2025-06-30", 1))

    c.execute("SELECT COUNT(*) FROM niveles")
    if c.fetchone()[0] == 0:
        for nivel in [("Preescolar", "Educación inicial"), ("Primaria", "Educación primaria"), ("Secundaria", "Educación secundaria")]:
            c.execute("INSERT INTO niveles (nombre, descripcion) VALUES (?,?)", nivel)

    c.execute("SELECT COUNT(*) FROM grados")
    if c.fetchone()[0] == 0:
        grados = [
            ("1° Preescolar", 1), ("2° Preescolar", 1), ("3° Preescolar", 1),
            ("1° Primaria", 2), ("2° Primaria", 2), ("3° Primaria", 2),
            ("4° Primaria", 2), ("5° Primaria", 2), ("6° Primaria", 2),
            ("1° Secundaria", 3), ("2° Secundaria", 3), ("3° Secundaria", 3),
        ]
        for g in grados:
            c.execute("INSERT INTO grados (nombre, nivel_id) VALUES (?,?)", g)

    conn.commit()
    conn.close()
    print("Base de datos inicializada correctamente")