"""Ayarlar: kısayol, yazının dili ve kayıt klasörü."""

from PySide6.QtGui import QKeySequence
from PySide6.QtWidgets import (
    QComboBox,
    QDialog,
    QDialogButtonBox,
    QFileDialog,
    QFormLayout,
    QHBoxLayout,
    QKeySequenceEdit,
    QLabel,
    QLineEdit,
    QPushButton,
)

import ayarlar
from windows import kisayolu_coz


class AyarPenceresi(QDialog):
    def __init__(self, ust=None):
        super().__init__(ust)
        self.setWindowTitle("Ayarlar")
        self.resize(520, 180)

        self.kisayol = QKeySequenceEdit(QKeySequence(ayarlar.kisayol()))
        self.kisayol.setMaximumSequenceLength(1)

        self.dil = QComboBox()
        for kod, ad in ayarlar.DILLER.items():
            self.dil.addItem(ad, kod)
        self.dil.setCurrentIndex(self.dil.findData(ayarlar.kaynak_dil()))

        klasor = ayarlar.kayit_klasoru()
        self.klasor = QLineEdit(str(klasor or ""), readOnly=True)
        sec = QPushButton("Seç...")
        sec.clicked.connect(self._klasor_sec)
        klasor_satiri = QHBoxLayout()
        klasor_satiri.addWidget(self.klasor)
        klasor_satiri.addWidget(sec)

        self.uyari = QLabel()
        self.uyari.setWordWrap(True)
        dugmeler = QDialogButtonBox()
        tamam = dugmeler.addButton("Kaydet", QDialogButtonBox.AcceptRole)
        vazgec = dugmeler.addButton("Vazgeç", QDialogButtonBox.RejectRole)
        tamam.setObjectName("yesil")
        tamam.clicked.connect(self._kaydet)
        vazgec.clicked.connect(self.reject)

        form = QFormLayout(self)
        form.addRow("Kısayol:", self.kisayol)
        form.addRow("Yazının dili:", self.dil)
        form.addRow("Kayıt klasörü:", klasor_satiri)
        form.addRow(self.uyari)
        form.addRow(dugmeler)

    def _klasor_sec(self):
        yol = QFileDialog.getExistingDirectory(
            self, "Kayıtlar hangi klasöre yazılsın?"
        )
        if yol:
            self.klasor.setText(yol)

    def _kaydet(self):
        yazi = self.kisayol.keySequence().toString(QKeySequence.PortableText)
        if kisayolu_coz(yazi) is None:
            self.uyari.setText(
                "Kısayolda Ctrl ya da Alt ve bir harf, rakam veya F1-F12 olmalı."
            )
            return
        try:
            ayarlar.kisayolu_yaz(yazi)
            ayarlar.kaynak_dili_yaz(self.dil.currentData())
            if self.klasor.text():
                ayarlar.kayit_klasorunu_yaz(self.klasor.text())
        except OSError as hata:
            self.uyari.setText(f"Ayarlar kaydedilemedi: {hata}")
            return
        self.accept()
