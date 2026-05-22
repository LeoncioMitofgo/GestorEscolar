@echo off
chcp 65001 >nul
title Colegio Santo Ángel — Instalador

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║       COLEGIO SANTO ÁNGEL                    ║
echo  ║       Sistema de Gestión Escolar             ║
echo  ║       Instalador v1.0                        ║
echo  ╚══════════════════════════════════════════════╝
echo.

:: Check Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Python no está instalado.
    echo  Por favor descárgalo de: https://www.python.org/downloads/
    echo  IMPORTANTE: Marca "Add Python to PATH" durante la instalación.
    pause
    exit /b 1
)

echo  [OK] Python encontrado
echo.
echo  Instalando dependencias... (esto puede tardar 1-2 minutos)
echo.

pip install -r requirements.txt --quiet
if %errorlevel% neq 0 (
    echo  [ERROR] No se pudieron instalar las dependencias.
    pause
    exit /b 1
)

echo.
echo  [OK] Dependencias instaladas correctamente
echo.
echo  ══════════════════════════════════════════════
echo   Sistema listo. Iniciando servidor...
echo  ══════════════════════════════════════════════
echo.
echo  El sistema se abrirá en tu navegador en unos segundos.
echo  Dirección: http://localhost:8000
echo.
echo  Para acceder desde otras computadoras en la red,
echo  usa la IP de este equipo seguida de :8000
echo  Ejemplo: http://192.168.1.100:8000
echo.
echo  Usuarios iniciales:
echo    Admin:      admin / admin123
echo    Secretaria: secretaria / secretaria123
echo.
echo  [Presiona Ctrl+C para detener el servidor]
echo.

:: Open browser after 3 seconds
timeout /t 3 /nobreak >nul
start http://localhost:8000

:: Start server
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000

pause
