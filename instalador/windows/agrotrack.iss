; Instalador do AgroTrack (Inno Setup 6). Montado por montar.ps1.
; Fica em C:\AgroTrack: não pede senha de administrador e evita caminhos com acento.
[Setup]
AppId={{6E0B7C1B-6C55-4B57-9D0B-2F6A0B6E8C11}
AppName=AgroTrack
AppVersion={#Versao}
AppPublisher=AgroTrack
DefaultDirName={sd}\AgroTrack
DisableDirPage=yes
DisableProgramGroupPage=yes
DefaultGroupName=AgroTrack
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=saida
OutputBaseFilename=Instalar-AgroTrack
SetupIconFile=agrotrack.ico
UninstallDisplayIcon={app}\AgroTrack.exe
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
CloseApplications=no

[Languages]
Name: "br"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[InstallDelete]
; Limpa a versão anterior do programa. Os dados ficam em {app}\dados e não são tocados.
Type: filesandordirs; Name: "{app}\app\app"
Type: filesandordirs; Name: "{app}\app\bootstrap"
Type: filesandordirs; Name: "{app}\app\config"
Type: filesandordirs; Name: "{app}\app\database"
Type: filesandordirs; Name: "{app}\app\lang"
Type: filesandordirs; Name: "{app}\app\resources"
Type: filesandordirs; Name: "{app}\app\routes"
Type: filesandordirs; Name: "{app}\app\vendor"
Type: filesandordirs; Name: "{app}\app\public\build"
Type: filesandordirs; Name: "{app}\php"

[Dirs]
Name: "{app}\dados"; Flags: uninsneveruninstall
Name: "{app}\app\bootstrap\cache"

[Files]
Source: "pacote\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autodesktop}\AgroTrack"; Filename: "{app}\AgroTrack.exe"
Name: "{group}\AgroTrack"; Filename: "{app}\AgroTrack.exe"
Name: "{group}\AgroTrack - Restaurar cópia de segurança"; Filename: "{app}\AgroTrack.exe"; Parameters: "--restaurar"
Name: "{group}\AgroTrack - Esqueci a senha"; Filename: "{app}\AgroTrack.exe"; Parameters: "--nova-senha"

[Run]
Filename: "{app}\AgroTrack.exe"; Description: "Abrir o AgroTrack agora"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{app}\AgroTrack.exe"; Parameters: "--parar --silencioso"; RunOnceId: "Parar"
; rmdir numa junção remove só o atalho, nunca as fotos.
Filename: "{cmd}"; Parameters: "/c rmdir ""{app}\app\public\storage"""; Flags: runhidden; RunOnceId: "Fotos"

[UninstallDelete]
Type: files; Name: "{app}\app\.env"
Type: filesandordirs; Name: "{app}\app\bootstrap"

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Codigo: Integer;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\AgroTrack.exe')) then
    if (not Exec(ExpandConstant('{app}\AgroTrack.exe'), '--parar --silencioso', '', SW_HIDE, ewWaitUntilTerminated, Codigo)) or (Codigo <> 0) then
      Result := 'Não foi possível fechar o AgroTrack. Reinicie o computador e tente de novo.';
end;
