CREATE TABLE IF NOT EXISTS kullanici (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kullanici_adi TEXT NOT NULL UNIQUE,
  eposta TEXT NOT NULL UNIQUE,
  tuz TEXT NOT NULL,
  ozet TEXT NOT NULL,              -- şifreden türetilen anahtarın özeti; şifrenin kendisi saklanmaz
  kurtarma TEXT,                   -- kurtarma kodunun özeti; kodun kendisi saklanmaz
  hatali INTEGER NOT NULL DEFAULT 0,
  kilit INTEGER NOT NULL DEFAULT 0,
  olusturma TEXT NOT NULL,
  riza_tarihi TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS oturum (
  ozet TEXT PRIMARY KEY,
  kullanici_id INTEGER NOT NULL,
  bitis INTEGER NOT NULL
);

-- Kullanıcının bütün kayıtları cihazdaki yapıyla aynı şekilde tek satırda durur.
CREATE TABLE IF NOT EXISTS veri (
  kullanici_id INTEGER PRIMARY KEY,
  surum INTEGER NOT NULL,
  icerik TEXT NOT NULL
);
