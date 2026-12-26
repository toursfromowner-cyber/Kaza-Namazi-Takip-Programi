"""Ayarları uygulama klasöründeki ayarlar.json dosyasında tutar."""

import json
from pathlib import Path

from yol import VERI

DOSYA = VERI / "ayarlar.json"
DILLER = {"en": "İngilizce", "de": "Almanca"}
# Almanca paketi olmayan kurulumda (küçük paket) seçenek gösterilmez.
_PAKETLER = Path.home() / ".local" / "share" / "argos-translate" / "packages"
if not any(_PAKETLER.glob("translate-de_en*")):
    del DILLER["de"]


def oku():
    try:
        return json.loads(DOSYA.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def kayit_klasoru():
    """Seçilmiş ve hâlâ var olan kayıt klasörü, yoksa None."""
    yol = oku().get("kayit_klasoru")
    return Path(yol) if yol and Path(yol).is_dir() else None


def kayit_klasorunu_yaz(yol):
    _yaz("kayit_klasoru", str(yol))


def kaynak_dil():
    dil = oku().get("kaynak_dil")
    return dil if dil in DILLER else "en"


def kaynak_dili_yaz(dil):
    _yaz("kaynak_dil", dil)


def kisayol():
    return oku().get("kisayol") or "Ctrl+Shift+C"


def kisayolu_yaz(yazi):
    _yaz("kisayol", yazi)


def _yaz(anahtar, deger):
    ayar = oku()
    ayar[anahtar] = deger
    DOSYA.write_text(
        json.dumps(ayar, ensure_ascii=False, indent=2), encoding="utf-8"
    )
