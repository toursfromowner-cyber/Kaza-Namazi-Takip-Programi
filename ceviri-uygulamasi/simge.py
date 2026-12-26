"""Uygulamanın simgesi: mavi zemin üzerinde 'TR'."""

from PySide6.QtCore import Qt
from PySide6.QtGui import QColor, QFont, QIcon, QPainter, QPixmap

from yol import VERI

ICO = VERI / "simge.ico"


def resim_ciz(boyut=256):
    resim = QPixmap(boyut, boyut)
    resim.fill(Qt.transparent)
    boya = QPainter(resim)
    boya.setRenderHint(QPainter.Antialiasing)
    boya.setPen(Qt.NoPen)
    boya.setBrush(QColor("#00b8d9"))
    boya.drawRoundedRect(0, 0, boyut, boyut, boyut / 5, boyut / 5)
    yazi_tipi = QFont("Segoe UI")
    yazi_tipi.setPixelSize(int(boyut * 0.55))
    yazi_tipi.setBold(True)
    boya.setFont(yazi_tipi)
    boya.setPen(QColor("white"))
    boya.drawText(resim.rect(), Qt.AlignCenter, "TR")
    boya.end()
    return resim


def simge():
    return QIcon(resim_ciz())
