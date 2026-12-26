"""Saatin yanında bekler; kısayola basılınca kutu çizdirip çevirir."""

import sys

from windows import TekKopya, kisayol_mesaji_mi, kisayolu_kaydet
from yol import VERI

# Kısayoldan açınca (pythonw ya da .exe) konsol yoktur; mesajlar dosyaya yazılır.
if sys.stderr is None:
    sys.stdout = sys.stderr = open(
        VERI / "hata.log", "a", encoding="utf-8", buffering=1
    )

if "--dene" in sys.argv:
    from kendini_dene import dene

    sys.exit(dene())

kopya = TekKopya()
if __name__ == "__main__" and not kopya.ilk:
    kopya.haber_ver()  # zaten açık: ona "çevir" de ve kapan
    sys.exit(0)

# ceviri (torch) Qt'den önce yüklenmeli, yoksa Windows'ta DLL hatası çıkabiliyor.
from ceviri import CeviriHatasi, cevir

from PySide6.QtCore import QAbstractNativeEventFilter, QThread, QTimer, Signal
from PySide6.QtWidgets import QApplication, QMenu, QSystemTrayIcon

import ayarlar
import tema
from ayar_penceresi import AyarPenceresi
from kayitlar_penceresi import KayitlarPenceresi
from okuma import yaziyi_oku
from secim import Secici
from simge import simge
from sonuc import SonucPenceresi


class CeviriIsi(QThread):
    """Okuma ve çeviri arka planda yapılır, pencere donmaz."""

    bitti = Signal(str, str)
    hata = Signal(str)

    def __init__(self):
        super().__init__()
        self.resim = None
        self.dil = "en"

    def run(self):
        try:
            metin = yaziyi_oku(self.resim, self.dil)
            self.bitti.emit(metin, cevir(metin, self.dil))
        except CeviriHatasi as hata:
            self.hata.emit(str(hata))
        except Exception as hata:
            self.hata.emit(f"Beklenmeyen hata: {hata}")


class KisayolDinleyici(QAbstractNativeEventFilter):
    def __init__(self, calis):
        super().__init__()
        self.calis = calis

    def nativeEventFilter(self, tur, mesaj):
        if bytes(tur) == b"windows_generic_MSG" and kisayol_mesaji_mi(int(mesaj)):
            QTimer.singleShot(0, self.calis)
            return True, 0
        return False, 0


class Uygulama:
    def __init__(self, qt):
        self.qt = qt
        self.pencere = SonucPenceresi()
        self.isi = CeviriIsi()
        self.isi.bitti.connect(self.pencere.goster)
        self.isi.hata.connect(self.pencere.hata_goster)
        # Dil değişince aynı görüntü yeniden okunup çevrilir.
        self.pencere.dil_degisti.connect(self.cevir)

        self.secici = Secici()
        self.secici.secildi.connect(self._secildi)
        self.secici.vazgecildi.connect(self._vazgecildi)
        self.pencere_acikti = False

        self.tepsi = QSystemTrayIcon(simge())
        menu = QMenu()
        menu.addAction("Çevir", self.sec)
        menu.addAction("Kayıtlar...", self._kayitlar)
        menu.addAction("Ayarlar...", self._ayarlar)
        menu.addSeparator()
        menu.addAction("Çıkış", qt.quit)
        self.menu = menu
        self.tepsi.setContextMenu(menu)
        self.tepsi.activated.connect(self._tiklandi)
        self.tepsi.show()
        self._kisayolu_uygula()

    def uyar(self, mesaj):
        self.tepsi.showMessage("Ekrandan Çeviri", mesaj, simge())

    def sec(self):
        if self.secici.ortuler:
            self.secici.vazgec()  # kısayola ikinci kez basmak moddan çıkarır
            return
        if QApplication.activeModalWidget():
            self.uyar("Önce açık olan pencereyi kapatın.")
            return
        if self.isi.isRunning():
            self.uyar("Önceki çeviri sürüyor, biraz bekleyin.")
            return
        # Sonuç penceresi görüntüye girmesin diye gizlenip kısaca beklenir.
        self.pencere_acikti = self.pencere.isVisible()
        self.pencere.hide()
        QTimer.singleShot(250, self._ortuyu_ac)

    def _vazgecildi(self):
        if self.pencere_acikti:
            self.pencere.show()  # önceki çeviri kaybolmasın

    def _ortuyu_ac(self):
        if not self.secici.ortuler:
            self.secici.baslat()

    def _secildi(self, resim):
        self.isi.resim = resim.toImage()  # QPixmap arka plana verilemez
        self.pencere.dili_ayardan_al()
        self.pencere.show()
        self.pencere.raise_()
        self.pencere.activateWindow()
        self.cevir(self.pencere.secili_dil())

    def cevir(self, dil):
        self.isi.wait()  # sinyal geldiğinde iş parçası henüz kapanmamış olabilir
        self.pencere.bekle()
        self.isi.dil = dil
        self.isi.start()

    def _tiklandi(self, neden):
        if neden == QSystemTrayIcon.Trigger:
            self.sec()

    def _kayitlar(self):
        if QApplication.activeModalWidget():
            return
        klasor = ayarlar.kayit_klasoru()
        if klasor is None:
            self.uyar("Henüz kayıt klasörü seçilmedi. Ayarlar'dan seçin.")
            return
        KayitlarPenceresi(klasor).exec()

    def _ayarlar(self):
        if QApplication.activeModalWidget():
            return
        kisayolu_kaydet("")  # yeni kısayol yazılırken eskisi devreye girmesin
        AyarPenceresi().exec()
        self.pencere.dili_ayardan_al()
        self._kisayolu_uygula()

    def _kisayolu_uygula(self):
        kisayol = ayarlar.kisayol()
        if kisayolu_kaydet(kisayol):
            self.tepsi.setToolTip(f"Ekrandan Çeviri ({kisayol})")
        else:
            self.tepsi.setToolTip("Ekrandan Çeviri (kısayol çalışmıyor)")
            self.uyar(
                f"{kisayol} başka bir program tarafından kullanılıyor. "
                "Ayarlar'dan başka kısayol seçin."
            )


def main():
    qt = QApplication(sys.argv)
    qt.setQuitOnLastWindowClosed(False)  # pencere kapansa da simge kalır
    qt.setWindowIcon(simge())
    tema.uygula(qt)
    uygulama = Uygulama(qt)

    dinleyici = KisayolDinleyici(uygulama.sec)
    qt.installNativeEventFilter(dinleyici)

    # Görev çubuğu kısayoluna yeniden tıklanınca kutu çizdirilir.
    zamanlayici = QTimer()
    zamanlayici.timeout.connect(
        lambda: uygulama.sec() if kopya.cagrildi_mi() else None
    )
    zamanlayici.start(200)

    uygulama.sec()
    kod = qt.exec()
    uygulama.tepsi.hide()
    uygulama.isi.wait()
    sys.exit(kod)


if __name__ == "__main__":
    main()
