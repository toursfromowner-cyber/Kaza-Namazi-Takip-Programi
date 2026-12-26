"""Eski kayıtları gösterir, seçilenleri onay alarak siler."""

from PySide6.QtCore import QFile, Qt
from PySide6.QtWidgets import (
    QAbstractItemView,
    QDialog,
    QHBoxLayout,
    QLabel,
    QListWidget,
    QListWidgetItem,
    QMessageBox,
    QPlainTextEdit,
    QPushButton,
    QVBoxLayout,
)

from kayit import listele


class KayitlarPenceresi(QDialog):
    def __init__(self, klasor, ust=None):
        super().__init__(ust)
        self.klasor = klasor
        self.setWindowTitle("Kayıtlar")
        self.resize(800, 500)

        self.liste = QListWidget()
        # Ctrl ya da Shift ile birden fazla kayıt seçilebilir.
        self.liste.setSelectionMode(QAbstractItemView.ExtendedSelection)
        self.icerik = QPlainTextEdit(readOnly=True)
        self.durum = QLabel()
        self.durum.setWordWrap(True)
        self.sil_dugmesi = QPushButton("Seçileni sil")
        kapat_dugmesi = QPushButton("Kapat")

        self.sil_dugmesi.setObjectName("mercan")
        self.liste.itemSelectionChanged.connect(self._secim_degisti)
        self.sil_dugmesi.clicked.connect(self._sil)
        kapat_dugmesi.clicked.connect(self.close)

        orta = QHBoxLayout()
        orta.addWidget(self.liste, 1)
        orta.addWidget(self.icerik, 2)

        dugmeler = QHBoxLayout()
        dugmeler.addStretch()
        dugmeler.addWidget(self.sil_dugmesi)
        dugmeler.addWidget(kapat_dugmesi)

        yerlesim = QVBoxLayout(self)
        yerlesim.addLayout(orta)
        yerlesim.addWidget(self.durum)
        yerlesim.addLayout(dugmeler)

        self.yenile()

    def yenile(self):
        self.liste.clear()
        self.icerik.clear()
        self.sil_dugmesi.setEnabled(False)
        try:
            dosyalar = listele(self.klasor)
        except OSError as hata:
            self.durum.setText(f"Klasör okunamadı: {hata}")
            return
        for dosya in dosyalar:
            oge = QListWidgetItem(dosya.stem)
            oge.setData(Qt.UserRole, str(dosya))
            self.liste.addItem(oge)
        self.durum.setText(f"{len(dosyalar)} kayıt: {self.klasor}")

    def _secim_degisti(self):
        secili = self.liste.selectedItems()
        self.sil_dugmesi.setEnabled(bool(secili))
        self.icerik.clear()
        if len(secili) != 1:
            return
        try:
            with open(secili[0].data(Qt.UserRole), encoding="utf-8") as f:
                self.icerik.setPlainText(f.read())
        except (OSError, UnicodeError) as hata:
            self.icerik.setPlainText(f"Dosya okunamadı: {hata}")

    def _onay_al(self, adet):
        kutu = QMessageBox(self)
        kutu.setWindowTitle("Emin misiniz?")
        kutu.setText(f"{adet} kayıt Geri Dönüşüm Kutusu'na gönderilsin mi?")
        evet = kutu.addButton("Sil", QMessageBox.DestructiveRole)
        vazgec = kutu.addButton("Vazgeç", QMessageBox.RejectRole)
        kutu.setDefaultButton(vazgec)
        kutu.exec()
        return kutu.clickedButton() is evet

    def _sil(self):
        yollar = [o.data(Qt.UserRole) for o in self.liste.selectedItems()]
        if not yollar or not self._onay_al(len(yollar)):
            return
        # Kalıcı silmez; çöp kutusuna taşınamazsa dosyaya dokunulmaz.
        kalanlar = [yol for yol in yollar if not QFile(yol).moveToTrash()]
        self.yenile()
        if kalanlar:
            self.durum.setText(f"{len(kalanlar)} kayıt silinemedi.")
