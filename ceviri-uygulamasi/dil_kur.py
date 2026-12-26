"""Çeviri paketlerini bir kez indirip kurar. Kurulu olanları atlar."""

from argostranslate import package

# Almanca, İngilizce üzerinden Türkçeye çevrilir.
GEREKENLER = [("en", "tr"), ("de", "en")]

package.update_package_index()
mevcut = package.get_available_packages()
kurulu = {(p.from_code, p.to_code) for p in package.get_installed_packages()}

for kaynak, hedef in GEREKENLER:
    if (kaynak, hedef) in kurulu:
        print(f"{kaynak} -> {hedef}: zaten kurulu")
        continue
    paket = next(
        p for p in mevcut if p.from_code == kaynak and p.to_code == hedef
    )
    package.install_from_path(paket.download())
    print(f"{kaynak} -> {hedef}: kuruldu")
