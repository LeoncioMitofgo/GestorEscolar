# 🏫 Colegio Santo Ángel — Sistema de Gestión Escolar

Sistema de gestión escolar completo para uso offline en red local.

---

## 🚀 Instalación (primera vez)

### Requisitos
- Windows 10 o superior
- Python 3.10 o superior → [Descargar aquí](https://www.python.org/downloads/)
  - ⚠️ **IMPORTANTE:** Durante la instalación de Python, marcar **"Add Python to PATH"**

### Pasos
1. Coloca la carpeta `santo-angel` en tu computadora (ej: `C:\santo-angel`)
2. Haz doble clic en **`INSTALAR.bat`**
3. Espera que instale las dependencias (1-2 min la primera vez)
4. El sistema abrirá automáticamente en tu navegador

---

## ▶️ Uso diario

Haz doble clic en **`INICIAR.bat`** para arrancar el sistema.

El navegador abrirá automáticamente en `http://localhost:8000`

---

## 🌐 Acceso desde otras computadoras en la red

1. El servidor debe estar corriendo en la PC de secretaría
2. Conoce la IP local de esa PC:
   - Abre CMD y escribe: `ipconfig`
   - Busca "Dirección IPv4", ej: `192.168.1.100`
3. Desde las otras PCs, abre el navegador y escribe:
   `http://192.168.1.100:8000`

---

## 👤 Credenciales iniciales

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| admin | admin123 | Administrador |
| secretaria | secretaria123 | Secretaria |

⚠️ **Cambia estas contraseñas desde el módulo "Usuarios del Sistema"**

---

## 📁 Estructura del proyecto

```
santo-angel/
├── backend/
│   ├── main.py          # Servidor principal
│   ├── database.py      # Base de datos SQLite
│   ├── auth.py          # Autenticación JWT
│   └── routers/         # Endpoints de la API
├── frontend/
│   ├── templates/       # Páginas HTML
│   └── static/js/       # Módulos JavaScript
├── data/                # Base de datos y archivos subidos
├── INSTALAR.bat         # Instalador (primera vez)
├── INICIAR.bat          # Inicio diario
└── requirements.txt     # Dependencias Python
```

---

## 📦 Módulos del sistema

- **Alumnos** — Ficha completa, foto, documentos, tutor, historial académico
- **Matrículas** — Total/parcial, registro de pagos, historial
- **Notas** — Por trimestre (3), boletines imprimibles
- **Profesores** — Registro y gestión completa
- **Aulas** — Secciones, grados, años escolares, materias
- **Circulares** — Templates para anuncios y comunicados imprimibles
- **Usuarios** — Control de acceso con roles

---

## 🖨️ Documentos imprimibles

- Ficha completa del alumno
- Lista de alumnos por aula (con columna de asistencia)
- Lista general de alumnos
- Lista general de profesores
- Boletín de notas (3 trimestres)
- Historial de pagos de matrícula
- Circulares y comunicados

---

## 💾 Respaldo de datos

La base de datos está en `data/santo_angel.db`.
Haz copias de seguridad regulares de este archivo.

---

## ❓ Soporte técnico

En caso de problemas, verificar:
1. Python instalado correctamente con PATH activado
2. Puerto 8000 no bloqueado por el firewall de Windows
3. El script INICIAR.bat se ejecuta como administrador si hay problemas de red
