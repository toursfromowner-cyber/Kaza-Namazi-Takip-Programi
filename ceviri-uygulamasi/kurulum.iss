; Inno Setup betiği: önce exe_yap.py, sonra ISCC.exe kurulum.iss
#define Ad "Ekrandan Çeviri"
#define Profil GetEnv("USERPROFILE")

[Setup]
AppId=EkrandanCeviri
AppName={#Ad}
AppVersion=1.0
; Yönetici izni istemez. Uygulama ayarlarını kendi klasörüne yazabilmeli.
PrivilegesRequired=lowest
DefaultDirName={localappdata}\Programs\EkrandanCeviri
DisableProgramGroupPage=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=kurulum
; Küçük paket için: ISCC.exe /DYALNIZ_EN kurulum.iss
#ifdef YALNIZ_EN
OutputBaseFilename=EkrandanCeviriKurulum-EN
#else
OutputBaseFilename=EkrandanCeviriKurulum
#endif
SetupIconFile=simge.ico
UninstallDisplayIcon={app}\EkrandanCeviri.exe
Compression=lzma2/ultra64
LZMAUseSeparateProcess=yes
LZMADictionarySize=65536
SolidCompression=yes

[Languages]
Name: "tr"; MessagesFile: "compiler:Languages\Turkish.isl"

[Files]
#ifdef YALNIZ_EN
  #define Derleme "dist_en"
#else
  #define Derleme "dist"
#endif
Source: "{#Derleme}\EkrandanCeviri\*"; DestDir: "{app}"; Excludes: "ayarlar.json,hata.log,deneme.txt,opengl32sw.dll,\_internal\PySide6\translations\*"; Flags: recursesubdirs ignoreversion
; Çeviri paketleri: kaldırınca silinmez, başka programlar da kullanabilir.
#ifdef YALNIZ_EN
  #define Atla "translate-de_en*"
#else
  #define Atla ""
#endif
Source: "{#Profil}\.local\share\argos-translate\packages\*"; DestDir: "{%USERPROFILE}\.local\share\argos-translate\packages"; Excludes: "{#Atla}"; Flags: recursesubdirs uninsneveruninstall
Source: "{#Profil}\.local\cache\argos-translate\spacy\*"; DestDir: "{%USERPROFILE}\.local\cache\argos-translate\spacy"; Flags: recursesubdirs uninsneveruninstall
Source: "{#Profil}\stanza_resources\*"; DestDir: "{%USERPROFILE}\stanza_resources"; Flags: recursesubdirs onlyifdoesntexist uninsneveruninstall

[Icons]
Name: "{userprograms}\{#Ad}"; Filename: "{app}\EkrandanCeviri.exe"
Name: "{userdesktop}\{#Ad}"; Filename: "{app}\EkrandanCeviri.exe"

[Run]
Filename: "{app}\EkrandanCeviri.exe"; Description: "{#Ad} uygulamasını aç"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: files; Name: "{app}\hata.log"
Type: files; Name: "{app}\ayarlar.json"
