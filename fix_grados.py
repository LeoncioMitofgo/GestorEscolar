import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "santo_angel.db")

conn = sqlite3.connect(DB_PATH)
c = conn.cursor()

c.execute('DELETE FROM grados')
c.execute('DELETE FROM niveles')

niveles = [
    ('Preescolar',   'Educacion inicial'),
    ('Primaria',     'Educacion primaria'),
    ('Secundaria',   'Educacion secundaria ESBA'),
    ('Bachillerato', 'Educacion bachillerato'),
]
for n in niveles:
    c.execute('INSERT INTO niveles (nombre, descripcion) VALUES (?,?)', n)

grados = [
    ('Preescolar I',  1), ('Preescolar II', 1),
    ('Primero de Primaria',  2), ('Segundo de Primaria', 2),
    ('Tercero de Primaria',  2), ('Cuarto de Primaria',  2),
    ('Quinto de Primaria',   2), ('Sexto de Primaria',   2),
    ('Primero ESBA',  3), ('Segundo ESBA', 3),
    ('Tercero ESBA',  3), ('Cuarto ESBA',  3),
    ('Primero de Bach', 4), ('Segundo de Bach', 4),
]
for g in grados:
    c.execute('INSERT INTO grados (nombre, nivel_id) VALUES (?,?)', g)

conn.commit()
conn.close()
print('Grados actualizados correctamente')