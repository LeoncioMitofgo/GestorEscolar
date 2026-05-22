@echo off
chcp 65001 >nul
title Colegio Santo Ángel — Sistema Activo

echo.
echo  ╔══════════════════════════════════════════════╗
echo  ║       COLEGIO SANTO ÁNGEL                    ║
echo  ║       Sistema de Gestión Escolar             ║
echo  ╚══════════════════════════════════════════════╝
echo.
echo  Iniciando sistema...

timeout /t 2 /nobreak >nul
start http://localhost:8000
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
