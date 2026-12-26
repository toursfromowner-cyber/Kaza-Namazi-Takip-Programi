"""dist\\EkrandanCeviri\\EkrandanCeviri.exe dosyasını üretir."""

import shutil
import sys
from pathlib import Path

import PyInstaller.__main__
from PySide6.QtGui import QGuiApplication

from simge import ICO, resim_ciz

KLASOR = Path(__file__).parent
HEDEF = KLASOR / "dist" / "EkrandanCeviri"

qt = QGuiApplication(sys.argv)
if not resim_ciz().save(str(ICO), "ICO"):
    sys.exit("Simge dosyası yazılamadı.")

secenekler = [
    str(KLASOR / "main.py"),
    "--name=EkrandanCeviri",
    "--windowed",  # siyah konsol penceresi olmasın
    "--noconfirm",
    f"--icon={ICO}",
    f"--distpath={KLASOR / 'dist'}",
    f"--workpath={KLASOR / 'build'}",
    f"--specpath={KLASOR / 'build'}",
]
# Bu paketlerin veri dosyaları kendiliğinden bulunmuyor.
for paket in ("argostranslate", "stanza", "spacy", "xx_sent_ud_sm", "winrt"):
    secenekler.append(f"--collect-all={paket}")

# Yeniden derlemede kullanıcının ayarları silinmesin.
ayar = HEDEF / "ayarlar.json"
eski_ayar = ayar if ayar.exists() else KLASOR / "ayarlar.json"
yedek = eski_ayar.read_bytes() if eski_ayar.exists() else None

PyInstaller.__main__.run(secenekler)

if yedek is not None:
    ayar.write_bytes(yedek)
shutil.copy(ICO, HEDEF / "simge.ico")
print("Hazır:", HEDEF / "EkrandanCeviri.exe")
