"""Sonuç penceresi: asıl metin, çeviri ve Kaydet / Kopyala / Sil düğmeleri."""

from PySide6.QtCore import QEvent, QTimer, Signal
from PySide6.QtWidgets import (
    QApplication,
    QComboBox,
    QFileDialog,
    QHBoxLayout,
    QLabel,
    QPlainTextEdit,
    QPushButton,
    QVBoxLayout,
    QWidget,
)

import ayarlar
from kayit import kaydet
from kayitlar_penceresi import KayitlarPenceresi


class SonucPenceresi(QWidget):
    dil_degisti = Signal(str)

    def __init__(self):
        super().__init__()
        self.setWindowTitle("Çeviri")
        self.resize(700, 500)

        self.asil = QPlainTextEdit(readOnly=True)
        self.turkce = QPlainTextEdit(readOnly=True)
        self.turkce.setObjectName("ceviri")
        self.durum = QLabel()
        self.durum.setWordWrap(True)

        self.kaydet_dugmesi = QPushButton("Kaydet")
        self.kopyala_dugmesi = QPushButton("Kopyala")
        self.sil_dugmesi = QPushButton("Sil")
        self.klasor_dugmesi = QPushButton("Kayıt klasörü...")
        self.kaydet_dugmesi.clicked.connect(self._kaydet)
        self.kopyala_dugmesi.clicked.connect(self._kopyala)
        self.sil_dugmesi.clicked.connect(self.close)  # kaydetmeden kapatır
        self.klasor_dugmesi.clicked.connect(self._klasor_sec)
        self.kaydet_dugmesi.setObjectName("yesil")
        self.sil_dugmesi.setObjectName("mercan")
        self.klasor_dugmesi.setObjectName("sari")

        dugmeler = QHBoxLayout()
        dugmeler.addWidget(self.klasor_dugmesi)
        kayitlar_dugmesi = QPushButton("Kayıtlar...")
        kayitlar_dugmesi.setObjectName("mor")
        kayitlar_dugmesi.clicked.connect(self._kayitlari_ac)
        dugmeler.addWidget(kayitlar_dugmesi)
        dugmeler.addStretch()
        for dugme in (self.kaydet_dugmesi, self.kopyala_dugmesi, self.sil_dugmesi):
            dugmeler.addWidget(dugme)

        self.dil_kutusu = QComboBox()
        for kod, ad in ayarlar.DILLER.items():
            self.dil_kutusu.addItem(ad, kod)
        self.dil_kutusu.setCurrentIndex(
            self.dil_kutusu.findData(ayarlar.kaynak_dil())
        )
        self.dil_kutusu.currentIndexChanged.connect(self._dil_sec)

        dil_satiri = QHBoxLayout()
        dil_satiri.addWidget(QLabel("Yazının dili:"))
        dil_satiri.addWidget(self.dil_kutusu)
        dil_satiri.addStretch()

        yerlesim = QVBoxLayout(self)
        yerlesim.addLayout(dil_satiri)
        yerlesim.addWidget(QLabel("Asıl metin"))
        yerlesim.addWidget(self.asil)
        yerlesim.addWidget(QLabel("Türkçesi"))
        yerlesim.addWidget(self.turkce)
        yerlesim.addWidget(self.durum)
        yerlesim.addLayout(dugmeler)

        self.iletisim_acik = False  # klasör seçme ya da Kayıtlar açıkken
        self.bekle()

    def changeEvent(self, olay):
        super().changeEvent(olay)
        if olay.type() == QEvent.ActivationChange and not self.isActiveWindow():
            QTimer.singleShot(0, self._disari_tiklandiysa_kapat)

    def _disari_tiklandiysa_kapat(self):
        """Başka bir yere tıklanınca pencere kapanır."""
        if (
            self.isVisible()
            and not self.iletisim_acik
            and self.dil_kutusu.isEnabled()  # çeviri sürerken kapanmasın
            and QApplication.activeWindow() is None  # uygulamanın dışı
        ):
            self.close()

    def bekle(self):
        self.asil.clear()
        self.turkce.clear()
        self.durum.setText("Çevriliyor...")
        self.dil_kutusu.setEnabled(False)
        self.kaydet_dugmesi.setEnabled(False)
        self.kopyala_dugmesi.setEnabled(False)
        self.sil_dugmesi.setText("Sil")

    def secili_dil(self):
        return self.dil_kutusu.currentData()

    def dili_ayardan_al(self):
        """Dil ayarlar penceresinden değişmişse kutuyu günceller."""
        self.dil_kutusu.blockSignals(True)
        self.dil_kutusu.setCurrentIndex(
            self.dil_kutusu.findData(ayarlar.kaynak_dil())
        )
        self.dil_kutusu.blockSignals(False)

    def _dil_sec(self):
        try:
            ayarlar.kaynak_dili_yaz(self.secili_dil())
        except OSError:
            pass  # ayar yazılamasa da bu seferlik çeviri yapılır
        self.dil_degisti.emit(self.secili_dil())

    def goster(self, metin, ceviri):
        self.dil_kutusu.setEnabled(True)
        self.asil.setPlainText(metin)
        self.turkce.setPlainText(ceviri)
        self.durum.clear()
        self.kaydet_dugmesi.setEnabled(True)
        self.kopyala_dugmesi.setEnabled(True)

    def hata_goster(self, mesaj):
        self.dil_kutusu.setEnabled(True)  # yanlış dil seçildiyse değiştirilebilsin
        self.durum.setText(mesaj)

    def _klasor_sec(self):
        self.iletisim_acik = True
        yol = QFileDialog.getExistingDirectory(
            self, "Kayıtlar hangi klasöre yazılsın?"
        )
        self.iletisim_acik = False
        if yol:
            try:
                ayarlar.kayit_klasorunu_yaz(yol)
            except OSError as hata:
                self.durum.setText(f"Ayar kaydedilemedi: {hata}")
                return None
            self.durum.setText(f"Kayıt klasörü: {yol}")
        return yol

    def _kayitlari_ac(self):
        klasor = ayarlar.kayit_klasoru()
        if klasor is None:
            self.durum.setText("Henüz kayıt klasörü seçilmedi.")
            return
        self.iletisim_acik = True
        KayitlarPenceresi(klasor, self).exec()
        self.iletisim_acik = False

    def _kaydet(self):
        klasor = ayarlar.kayit_klasoru()
        if klasor is None:
            if not self._klasor_sec():
                return
            klasor = ayarlar.kayit_klasoru()
        try:
            dosya = kaydet(
                klasor, self.asil.toPlainText(), self.turkce.toPlainText()
            )
        except OSError as hata:
            self.durum.setText(f"Kaydedilemedi: {hata}")
            return
        self.durum.setText(f"Kaydedildi: {dosya}")
        self.kaydet_dugmesi.setEnabled(False)
        self.sil_dugmesi.setText("Kapat")

    def _kopyala(self):
        QApplication.clipboard().setText(self.turkce.toPlainText())
        self.durum.setText("Çeviri panoya kopyalandı.")
