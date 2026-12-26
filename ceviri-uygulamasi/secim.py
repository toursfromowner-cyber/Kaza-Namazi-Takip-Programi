"""Ekranda fareyle kutu çizdirir ve kutunun içindeki görüntüyü verir."""

from PySide6.QtCore import QObject, QPoint, QRect, Qt, Signal
from PySide6.QtGui import QColor, QGuiApplication, QPainter, QPen
from PySide6.QtWidgets import QWidget

EN_KUCUK_KENAR = 5  # bundan küçük kutu yanlışlıkla tıklama sayılır


class _Ortu(QWidget):
    """Tek bir ekranı kaplayan, o anki görüntüyü karartarak gösteren pencere."""

    def __init__(self, ekran, secici):
        super().__init__()
        self.secici = secici
        self.resim = ekran.grabWindow(0)  # pencere açılmadan önce alınmalı
        self.baslangic = None
        self.kutu = QRect()

        self.setWindowFlags(
            Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
        )
        self.setCursor(Qt.CrossCursor)
        self.setScreen(ekran)
        self.setGeometry(ekran.geometry())

    def _gercek_piksel(self, kutu):
        """Penceredeki kutuyu resmin gerçek piksellerine çevirir (%125, %150 için)."""
        oran_x = self.resim.width() / self.width()
        oran_y = self.resim.height() / self.height()
        return QRect(
            round(kutu.x() * oran_x),
            round(kutu.y() * oran_y),
            round(kutu.width() * oran_x),
            round(kutu.height() * oran_y),
        )

    def paintEvent(self, _olay):
        boya = QPainter(self)
        boya.drawPixmap(self.rect(), self.resim)
        boya.fillRect(self.rect(), QColor(0, 0, 0, 70))
        if not self.kutu.isEmpty():
            boya.drawPixmap(self.kutu, self.resim, self._gercek_piksel(self.kutu))
            boya.setPen(QPen(QColor(0, 230, 255), 3))
            boya.drawRect(self.kutu)

    def mousePressEvent(self, olay):
        if olay.button() == Qt.LeftButton:
            self.baslangic = olay.position().toPoint()
            self.kutu = QRect()
            self.update()
        elif olay.button() == Qt.RightButton:
            self.secici.vazgec()

    def mouseMoveEvent(self, olay):
        if self.baslangic is not None:
            self.kutu = self._kutu_yap(olay.position().toPoint())
            self.update()

    def mouseReleaseEvent(self, olay):
        if olay.button() != Qt.LeftButton or self.baslangic is None:
            return
        self.kutu = self._kutu_yap(olay.position().toPoint())
        self.baslangic = None
        if min(self.kutu.width(), self.kutu.height()) < EN_KUCUK_KENAR:
            self.secici.vazgec()  # kutu çizmeden tıklamak moddan çıkarır
            return
        self.secici.bitir(self.resim.copy(self._gercek_piksel(self.kutu)))

    def keyPressEvent(self, olay):
        if olay.key() == Qt.Key_Escape:
            self.secici.vazgec()

    def _kutu_yap(self, bitis: QPoint):
        # Her yöne çizilebilsin ve ekranın dışına taşmasın.
        x1, x2 = sorted((self.baslangic.x(), bitis.x()))
        y1, y2 = sorted((self.baslangic.y(), bitis.y()))
        return QRect(x1, y1, x2 - x1, y2 - y1).intersected(self.rect())


class Secici(QObject):
    """Her ekrana bir örtü açar. Kutu bir ekranın içinde çizilir."""

    secildi = Signal(object)  # QPixmap
    vazgecildi = Signal()

    def __init__(self):
        super().__init__()
        self.ortuler = []

    def baslat(self):
        self.ortuler = [_Ortu(ekran, self) for ekran in QGuiApplication.screens()]
        for ortu in self.ortuler:
            ortu.showFullScreen()
            ortu.raise_()
            ortu.activateWindow()

    def bitir(self, resim):
        self._kapat()
        self.secildi.emit(resim)

    def vazgec(self):
        self._kapat()
        self.vazgecildi.emit()

    def _kapat(self):
        for ortu in self.ortuler:
            ortu.close()
        self.ortuler = []
