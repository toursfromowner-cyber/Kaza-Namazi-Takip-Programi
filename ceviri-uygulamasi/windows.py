"""Windows'a özgü işler: tek kopya çalışma ve her yerde geçerli kısayol.

Qt kullanmayan kısım en başta: ikinci kopya ağır kütüphaneleri yüklemeden çıkar.
"""

import ctypes
from ctypes import wintypes

_kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
_user32 = ctypes.WinDLL("user32", use_last_error=True)

_kernel32.CreateEventW.restype = wintypes.HANDLE
_kernel32.CreateEventW.argtypes = [
    ctypes.c_void_p, wintypes.BOOL, wintypes.BOOL, wintypes.LPCWSTR
]
_kernel32.SetEvent.argtypes = [wintypes.HANDLE]
_kernel32.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
_user32.RegisterHotKey.argtypes = [
    wintypes.HWND, ctypes.c_int, wintypes.UINT, wintypes.UINT
]
_user32.UnregisterHotKey.argtypes = [wintypes.HWND, ctypes.c_int]

_ZATEN_VAR = 183
_WM_HOTKEY = 0x0312
_MOD = {"Alt": 0x1, "Ctrl": 0x2, "Shift": 0x4, "Meta": 0x8}
_TEKRARLAMA_YOK = 0x4000
_KIMLIK = 1


class TekKopya:
    """İlk kopya çağrıları dinler, sonraki kopyalar ona haber verip kapanır."""

    def __init__(self, ad="EkrandanCeviri.Cevir"):
        self.olay = _kernel32.CreateEventW(None, False, False, ad)
        self.ilk = ctypes.get_last_error() != _ZATEN_VAR

    def haber_ver(self):
        _user32.AllowSetForegroundWindow(-1)  # ilk kopya öne gelebilsin
        _kernel32.SetEvent(self.olay)

    def cagrildi_mi(self):
        return _kernel32.WaitForSingleObject(self.olay, 0) == 0


def kisayolu_coz(yazi):
    """'Ctrl+Shift+C' -> (tuş maskesi, tuş kodu). Geçersizse None."""
    *ekler, tus = yazi.split("+")
    if not all(e in _MOD for e in ekler) or not {"Ctrl", "Alt"} & set(ekler):
        return None
    if len(tus) == 1 and tus.isascii() and tus.isalnum():
        kod = ord(tus.upper())
    elif tus[:1] == "F" and tus[1:].isdigit() and 1 <= int(tus[1:]) <= 12:
        kod = 0x70 + int(tus[1:]) - 1
    else:
        return None
    maske = 0
    for ek in ekler:
        maske |= _MOD[ek]
    return maske, kod


def kisayolu_kaydet(yazi):
    """Kısayolu Windows'a tanıtır. Başka program kullanıyorsa False döner."""
    _user32.UnregisterHotKey(None, _KIMLIK)
    cozum = kisayolu_coz(yazi)
    if cozum is None:
        return False
    maske, kod = cozum
    return bool(
        _user32.RegisterHotKey(None, _KIMLIK, maske | _TEKRARLAMA_YOK, kod)
    )


def kisayol_mesaji_mi(adres):
    mesaj = wintypes.MSG.from_address(adres)
    return mesaj.message == _WM_HOTKEY and mesaj.wParam == _KIMLIK
