"""Uygulamanın canlı, açık renkleri."""

from PySide6.QtGui import QColor, QPalette

ZEMIN = "#f2fbff"  # çok açık mavi
YAZI = "#14323f"
TURKUAZ = "#00b8d9"
YESIL = "#2ecc71"
MERCAN = "#ff6b6b"
SARI = "#ffc93c"
MOR = "#8e7dff"

STIL = f"""
QWidget {{ color: {YAZI}; font-family: "Segoe UI"; font-size: 10pt; }}
QDialog, QMessageBox, SonucPenceresi {{ background: {ZEMIN}; }}
QPlainTextEdit, QListWidget, QLineEdit, QComboBox, QKeySequenceEdit QLineEdit {{
    background: white; border: 2px solid #b8ecf7; border-radius: 8px; padding: 4px;
    selection-background-color: {TURKUAZ}; selection-color: white;
}}
QPlainTextEdit#ceviri {{ background: #f0fff6; border-color: #a6edc4; font-size: 11pt; }}
QListWidget::item:selected {{ background: {TURKUAZ}; color: white; }}
QPushButton {{
    background: {TURKUAZ}; color: {YAZI}; font-weight: bold;
    border: none; border-radius: 8px; padding: 7px 16px;
}}
QPushButton#yesil {{ background: {YESIL}; }}
QPushButton#mercan {{ background: {MERCAN}; }}
QPushButton#sari {{ background: {SARI}; }}
QPushButton#mor {{ background: {MOR}; color: white; }}
QPushButton:hover {{ border: 2px solid {YAZI}; padding: 5px 14px; }}
QPushButton:disabled {{ background: #dbe7ec; color: #8aa0aa; }}
QMenu {{ background: white; border: 2px solid #b8ecf7; }}
QMenu::item {{ padding: 6px 24px; }}
QMenu::item:selected {{ background: {TURKUAZ}; }}
"""


def uygula(qt):
    # Windows koyu temada olsa da uygulama açık renkli kalsın.
    qt.setStyle("Fusion")
    palet = QPalette()
    for rol, renk in (
        (QPalette.Window, ZEMIN),
        (QPalette.WindowText, YAZI),
        (QPalette.Base, "#ffffff"),
        (QPalette.Text, YAZI),
        (QPalette.Button, "#e3f6fc"),
        (QPalette.ButtonText, YAZI),
        (QPalette.Highlight, TURKUAZ),
    ):
        palet.setColor(rol, QColor(renk))
    qt.setPalette(palet)
    qt.setStyleSheet(STIL)
