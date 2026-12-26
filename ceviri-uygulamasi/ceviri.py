"""Argos Translate ile internetsiz İngilizce-Türkçe çeviri."""

from argostranslate import translate

EN_FAZLA_KELIME = 1000


class CeviriHatasi(Exception):
    """Kullanıcıya gösterilecek sade hata mesajı."""


def cevir(metin, kaynak="en", hedef="tr"):
    if not metin.strip():
        raise CeviriHatasi("Seçilen alanda yazı bulunamadı.")
    if len(metin.split()) > EN_FAZLA_KELIME:
        raise CeviriHatasi("Yazı 1000 kelimeyi aşıyor. Daha küçük bir alan seçin.")
    diller = {dil.code: dil for dil in translate.get_installed_languages()}
    if kaynak not in diller or hedef not in diller:
        raise CeviriHatasi("Çeviri paketi kurulu değil. Önce dil_kur.py çalıştırın.")
    return translate.translate(metin, kaynak, hedef)
