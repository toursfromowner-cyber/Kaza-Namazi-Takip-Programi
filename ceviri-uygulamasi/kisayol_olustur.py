"""Masaüstüne ve Başlat menüsüne uygulamanın kısayolunu koyar."""

import os
import subprocess
import sys
from pathlib import Path

from PySide6.QtGui import QGuiApplication

from simge import ICO, resim_ciz

KLASOR = Path(__file__).parent

qt = QGuiApplication(sys.argv)
if not resim_ciz().save(str(ICO), "ICO"):
    sys.exit("Simge dosyası yazılamadı.")

# pythonw: siyah konsol penceresi açılmaz.
betik = """
$kabuk = New-Object -ComObject WScript.Shell
foreach ($yer in 'Desktop', 'Programs') {
    $yol = Join-Path ([Environment]::GetFolderPath($yer)) 'Ekrandan Çeviri.lnk'
    $k = $kabuk.CreateShortcut($yol)
    $k.TargetPath = $env:CEVIRI_PROGRAM
    $k.Arguments = $env:CEVIRI_ARGUMAN
    $k.WorkingDirectory = $env:CEVIRI_KLASOR
    $k.IconLocation = $env:CEVIRI_SIMGE
    $k.Save()
    Write-Output $yol
}
"""
# .exe yapıldıysa kısayol onu açar, yoksa Python ile main.py'yi.
EXE = KLASOR / "dist" / "EkrandanCeviri" / "EkrandanCeviri.exe"
if EXE.exists():
    program, argumanlar, calisma = EXE, "", EXE.parent
else:
    program = KLASOR / ".venv" / "Scripts" / "pythonw.exe"
    argumanlar, calisma = f'"{KLASOR / "main.py"}"', KLASOR
ortam = dict(
    os.environ,
    CEVIRI_PROGRAM=str(program),
    CEVIRI_ARGUMAN=argumanlar,
    CEVIRI_KLASOR=str(calisma),
    CEVIRI_SIMGE=str(ICO),
)
subprocess.run(
    ["powershell", "-NoProfile", "-Command", betik], env=ortam, check=True
)
