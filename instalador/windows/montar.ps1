# Monta o instalador do AgroTrack. Roda no GitHub Actions (windows-2025) e usa:
#   -Sistema  pasta do Laravel já com vendor (--no-dev) e public/build
#   PHP oficial do windows.php.net, PostgreSQL do PGROOT e Inno Setup 6
param([Parameter(Mandatory)][string]$Sistema, [Parameter(Mandatory)][string]$Versao)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot
Remove-Item pacote, saida, baixados -Recurse -Force -ErrorAction Ignore
New-Item -ItemType Directory pacote, saida, baixados | Out-Null

# Sistema
Copy-Item $Sistema pacote\app -Recurse -Force
[IO.File]::WriteAllText("$PWD\pacote\app\VERSAO", $Versao)

# PHP: última versão 8.4, conferida pelo SHA-256 publicado
$base = 'https://windows.php.net/downloads/releases'
$php = (Invoke-RestMethod "$base/releases.json").'8.4'.'nts-vs17-x64'.zip
Invoke-WebRequest "$base/$($php.path)" -OutFile baixados\php.zip
if ((Get-FileHash baixados\php.zip -Algorithm SHA256).Hash -ne $php.sha256) { throw 'O PHP baixado não confere com o SHA-256.' }
Expand-Archive baixados\php.zip pacote\php
Copy-Item php.ini, servidor.php pacote\php
Invoke-WebRequest 'https://curl.se/ca/cacert.pem' -OutFile pacote\php\cacert.pem

# PostgreSQL. A pasta de dados só abre na mesma versão principal: mudar daqui exige migrar os dados.
$pg = & "$env:PGROOT\bin\postgres.exe" --version
if ($pg -notmatch ' 17\.') { throw "Esperava PostgreSQL 17, veio: $pg" }
New-Item -ItemType Directory pacote\pgsql\bin | Out-Null
Copy-Item "$env:PGROOT\bin\*.dll" pacote\pgsql\bin
foreach ($p in 'postgres', 'initdb', 'pg_ctl', 'psql', 'pg_dump', 'pg_restore') { Copy-Item "$env:PGROOT\bin\$p.exe" pacote\pgsql\bin }
Copy-Item "$env:PGROOT\lib" pacote\pgsql\lib -Recurse
Copy-Item "$env:PGROOT\share" pacote\pgsql\share -Recurse
Get-ChildItem pacote\pgsql\lib -Recurse -Include *.lib, *.a | Remove-Item
Remove-Item pacote\pgsql\share\doc, pacote\pgsql\share\locale -Recurse -Force -ErrorAction Ignore

# Runtime do Visual C++ junto dos programas, para não precisar instalar nada à parte
foreach ($d in 'pacote\php', 'pacote\pgsql\bin') {
    foreach ($dll in 'vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll', 'msvcp140_1.dll', 'msvcp140_2.dll') {
        Copy-Item "$env:WINDIR\System32\$dll" $d -Force
    }
}

# Programa que abre o sistema
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 `
    /win32icon:agrotrack.ico "/resource:$PSScriptRoot\..\..\public\brand\icone-512.png,logo.png" `
    /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:Microsoft.VisualBasic.dll /out:pacote\AgroTrack.exe AgroTrack.cs

$iscc = (Get-Command iscc -ErrorAction Ignore).Source
if (-not $iscc) { $iscc = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" }
& $iscc /Qp "/DVersao=$Versao" agrotrack.iss
Get-Item saida\Instalar-AgroTrack.exe
