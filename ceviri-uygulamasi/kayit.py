"""Her çeviriyi ayrı bir Markdown dosyasına kaydeder."""

import re
from datetime import datetime
from pathlib import Path

# Yalnızca uygulamanın kendi yazdığı dosya adları. Klasördeki başka notlar
# listelenmez, böylece yanlışlıkla silinmez.
KAYIT_ADI = re.compile(r"\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(_\d+)?\.md")


def listele(klasor):
    """Kayıt dosyaları, en yenisi başta."""
    return sorted(
        (
            d
            for d in Path(klasor).iterdir()
            if d.is_file() and KAYIT_ADI.fullmatch(d.name)
        ),
        key=lambda d: d.stem,
        reverse=True,
    )


def kaydet(klasor, metin, ceviri, zaman=None):
    zaman = zaman or datetime.now()
    ad = zaman.strftime("%Y-%m-%d_%H-%M-%S")
    icerik = (
        f"## {zaman:%d.%m.%Y %H:%M}\n\n"
        f"**Asıl metin**\n\n{metin}\n\n"
        f"**Türkçesi**\n\n{ceviri}\n"
    )
    sira = 1
    while True:
        ek = "" if sira == 1 else f"_{sira}"
        dosya = Path(klasor) / f"{ad}{ek}.md"
        try:
            # "x": aynı adlı dosya varsa üzerine yazmaz.
            with dosya.open("x", encoding="utf-8") as f:
                f.write(icerik)
            return dosya
        except FileExistsError:
            sira += 1
