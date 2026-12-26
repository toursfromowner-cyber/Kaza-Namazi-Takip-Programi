"""Ayar, günlük ve simge dosyalarının duracağı klasör."""

import sys
from pathlib import Path

# .exe olarak çalışırken dosyalar .exe'nin yanında durur.
VERI = Path(
    sys.executable if getattr(sys, "frozen", False) else __file__
).parent
