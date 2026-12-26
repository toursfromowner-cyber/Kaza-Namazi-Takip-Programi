@echo off
rem Windows'a Ingilizce ve Almanca yazi tanimayi ekler. Yonetici izni ister.
net session >nul 2>&1
if errorlevel 1 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
echo Yazi tanima ekleniyor, internet gerekli. Birkac dakika surebilir...
powershell -NoProfile -Command "foreach ($d in 'en-US','de-DE') { try { Add-WindowsCapability -Online -Name ('Language.OCR~~~' + $d + '~0.0.1.0') -ErrorAction Stop | Out-Null; Write-Host ($d + ': tamam') } catch { Write-Host ($d + ': eklenemedi - ' + $_.Exception.Message) } }"
pause
