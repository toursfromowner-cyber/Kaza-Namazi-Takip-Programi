"""EkrandanCeviri.exe --dene: pencere açmadan okuma ve çeviriyi sınar."""

from ceviri import cevir  # torch Qt'den önce

from PySide6.QtCore import Qt
from PySide6.QtGui import QColor, QFont, QGuiApplication, QImage, QPainter

from okuma import yaziyi_oku
from yol import VERI


def dene():
    qt = QGuiApplication([])
    resim = QImage(500, 60, QImage.Format_RGB32)
    resim.fill(QColor("white"))
    boya = QPainter(resim)
    boya.setPen(QColor("black"))
    boya.setFont(QFont("Segoe UI", 14))
    boya.drawText(resim.rect(), Qt.AlignCenter, "I will visit the museum tomorrow.")
    boya.end()
    try:
        metin = yaziyi_oku(resim)
        sonuc = f"TAMAM\n{metin}\n{cevir(metin)}\n"
        kod = 0
    except Exception as hata:
        sonuc = f"HATA\n{type(hata).__name__}: {hata}\n"
        kod = 1
    (VERI / "deneme.txt").write_text(sonuc, encoding="utf-8")
    return kod
