"""Görüntüdeki yazıyı Windows'un kendi OCR özelliğiyle okur."""

import asyncio

import winocr
from PySide6.QtCore import Qt
from PySide6.QtGui import QImage
from winrt.windows.globalization import Language
from winrt.windows.media.ocr import OcrEngine

from ceviri import CeviriHatasi


def yaziyi_oku(resim, dil="en"):
    """QPixmap ya da QImage alır, içindeki yazıyı tek paragraf olarak döndürür."""
    goruntu = resim if isinstance(resim, QImage) else resim.toImage()
    # Küçük yazılar büyütülünce daha doğru okunuyor.
    if goruntu.height() < 200:
        goruntu = goruntu.scaled(
            goruntu.width() * 2,
            goruntu.height() * 2,
            Qt.IgnoreAspectRatio,
            Qt.SmoothTransformation,
        )
    goruntu = goruntu.convertToFormat(QImage.Format_RGBA8888)
    sonuc = asyncio.run(
        _tani(bytes(goruntu.constBits()), goruntu.width(), goruntu.height(), dil)
    )
    return satirlari_birlestir([satir.text for satir in sonuc.lines])


async def _tani(veri, genislik, yukseklik, dil):
    if not OcrEngine.is_language_supported(Language(dil)):
        raise CeviriHatasi(
            "Bu dil için Windows yazı tanıma kurulu değil. "
            "Windows Ayarları'ndan dili ekleyin."
        )
    return await winocr.recognize_bytes(veri, genislik, yukseklik, dil)


def satirlari_birlestir(satirlar):
    """Satır sonunda tireyle bölünen kelimeleri ve satırları birleştirir."""
    metin = ""
    for satir in satirlar:
        if metin.endswith("-"):
            metin = metin[:-1] + satir
        else:
            metin = f"{metin} {satir}".strip()
    return metin
