"""dist\\EkrandanCeviri\\EkrandanCeviri.exe dosyasını üretir."""

import shutil
import subprocess
import sys
from pathlib import Path

import PyInstaller.__main__
from PySide6.QtGui import QGuiApplication

from simge import ICO, resim_ciz

KLASOR = Path(__file__).parent
# --kucuk: küçük paket ayrı klasöre derlenir, açık uygulamaya dokunulmaz.
KUCUK = "--kucuk" in sys.argv
DIST = KLASOR / ("dist_en" if KUCUK else "dist")
HEDEF = DIST / "EkrandanCeviri"

qt = QGuiApplication(sys.argv)
if not resim_ciz().save(str(ICO), "ICO"):
    sys.exit("Simge dosyası yazılamadı.")

secenekler = [
    str(KLASOR / "main.py"),
    "--name=EkrandanCeviri",
    "--windowed",  # siyah konsol penceresi olmasın
    "--noconfirm",
    f"--icon={ICO}",
    f"--distpath={DIST}",
    f"--workpath={KLASOR / 'build' / DIST.name}",
    f"--specpath={KLASOR / 'build'}",
]
# Bu paketlerin veri dosyaları kendiliğinden bulunmuyor.
for paket in ("argostranslate", "stanza", "spacy", "xx_sent_ud_sm", "winrt"):
    secenekler.append(f"--collect-all={paket}")

# Açık uygulama dosyaları kilitler; derleme klasörü yarım silinmiş kalır.
acik = subprocess.run(
    ["tasklist", "/FI", "IMAGENAME eq EkrandanCeviri.exe", "/NH"],
    capture_output=True,
    check=True,
).stdout
if not KUCUK and b"EkrandanCeviri.exe" in acik:
    sys.exit("Önce uygulamayı kapatın: TR simgesi, Çıkış.")

# Yeniden derlemede ayarlar silinmesin. Yedek derlemeden önce diske yazılır,
# böylece derleme yarıda kalsa da kaybolmaz.
ayar = HEDEF / "ayarlar.json"
yedek = KLASOR / "ayarlar.json"
if not KUCUK and ayar.exists():
    shutil.copy(ayar, yedek)

PyInstaller.__main__.run(secenekler)

if not KUCUK and yedek.exists():
    shutil.copy(yedek, ayar)
shutil.copy(ICO, HEDEF / "simge.ico")
print("Hazır:", HEDEF / "EkrandanCeviri.exe")
