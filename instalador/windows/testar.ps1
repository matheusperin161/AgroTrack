# Instala e usa o AgroTrack num Windows limpo, como um usuário comum (sem administrador) e com acento no nome.
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot
$raiz = 'C:\AgroTrack'
$exe = "$raiz\AgroTrack.exe"
$url = 'http://127.0.0.1:8765'
$copias = 'C:\Users\José\Documents\AgroTrack - Copias de seguranca'

$senha = ConvertTo-SecureString "Tst-$([guid]::NewGuid())" -AsPlainText -Force
New-LocalUser 'José' -Password $senha | Out-Null
Add-LocalGroupMember -SID S-1-5-32-545 -Member 'José'
$cred = [pscredential]::new("$env:COMPUTERNAME\José", $senha)
Copy-Item saida\Instalar-AgroTrack.exe C:\Users\Public\

# Esconde o PHP e o PostgreSQL da máquina de testes: só vale o que veio no instalador
$env:PATH = ($env:PATH -split ';' | Where-Object { $_ -notmatch 'php|PostgreSQL' }) -join ';'

$temp = 'C:\Users\Public\temp-jose'
New-Item -ItemType Directory $temp | Out-Null
icacls $temp /grant '*S-1-5-32-545:(OI)(CI)M' | Out-Null
$doJose = @{
    TEMP = $temp; TMP = $temp; USERPROFILE = 'C:\Users\José'; USERNAME = 'José'
    APPDATA = 'C:\Users\José\AppData\Roaming'; LOCALAPPDATA = 'C:\Users\José\AppData\Local'
}

function Rodar([string]$programa, [string[]]$argumentos, [int]$limite = 300) {
    # O processo herda as variáveis de quem chama: troca pelas pastas do José, que não enxerga as do administrador
    $antes = @{}
    foreach ($v in $doJose.Keys) { $antes[$v] = [Environment]::GetEnvironmentVariable($v); Set-Item "env:$v" $doJose[$v] }
    try { $p = Start-Process $programa $argumentos -Credential $cred -LoadUserProfile -WorkingDirectory C:\Users\Public -PassThru }
    finally { foreach ($v in $antes.Keys) { Set-Item "env:$v" $antes[$v] } }
    $null = $p.Handle
    if (-not $p.WaitForExit($limite * 1000)) { throw "$programa $argumentos passou de $limite s" }
    if ($p.ExitCode -ne 0) { throw "$programa $argumentos saiu com $($p.ExitCode)" }
}
function Instalar { Rodar 'C:\Users\Public\Instalar-AgroTrack.exe' '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/LOG=$temp\instalar.log" }
function Confirmar([bool]$ok, [string]$o) { if (-not $ok) { throw "FALHOU: $o" }; Write-Host "ok: $o" }

try {
    $t = Measure-Command { Instalar }
    Write-Host "Instalou em $([int]$t.TotalSeconds) s"
    $t = Measure-Command { Rodar $exe '--silencioso' }
    Write-Host "Primeira abertura em $([int]$t.TotalSeconds) s"
    Confirmar ((Invoke-WebRequest "$url/up").StatusCode -eq 200) 'o sistema responde'
    $escuta = Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 8765, 54329
    Confirmar (-not ($escuta | Where-Object LocalAddress -ne '127.0.0.1')) 'só atende neste computador'

    node testar.mjs usar
    Rodar $exe '--parar', '--silencioso'
    Confirmar (-not (Get-Process postgres, php -ErrorAction Ignore | Where-Object Path -like "$raiz*")) 'desliga tudo'

    # Reabre, como depois de reiniciar o notebook. A cópia do dia já existe (vazia): apaga para gerar outra com o animal.
    Remove-Item "$copias\agrotrack-????-??-??.dump"
    $t = Measure-Command { Rodar $exe '--silencioso' }
    Write-Host "Aberturas seguintes em $([int]$t.TotalSeconds) s"
    node testar.mjs existe
    $copia = Get-ChildItem "$copias\agrotrack-????-??-??.dump"
    Confirmar ($copia.Count -eq 1) 'fez a cópia de segurança do dia'
    Confirmar ((Get-ChildItem "$copias\fotos" -Recurse -File).Count -eq 1) 'copiou a foto'

    node testar.mjs excluir
    Rodar $exe '--restaurar', "`"$($copia.FullName)`"", '--silencioso'
    node testar.mjs existe

    # Atualização por cima, sem perder dados
    [IO.File]::WriteAllText("$raiz\dados\versao.txt", 'versao-antiga')
    Instalar
    Rodar $exe '--silencioso'
    node testar.mjs existe
    Confirmar ((Get-ChildItem "$copias\agrotrack-antes-de-atualizar-*.dump").Count -eq 1) 'copiou antes de atualizar'

    Rodar $exe '--nova-senha', '--silencioso'
    $env:NOVA_SENHA = [regex]::Match((Get-Content "$raiz\dados\nova-senha.txt" -Raw), 'campo\d+').Value
    node testar.mjs entrar

    Rodar "$raiz\unins000.exe" '/VERYSILENT', '/SUPPRESSMSGBOXES'
    Start-Sleep 5
    Confirmar (Test-Path "$raiz\dados\banco\PG_VERSION") 'desinstalar guarda os dados'
    Confirmar ((Get-ChildItem "$raiz\dados\armazenamento\app\public" -Recurse -File).Count -eq 1) 'desinstalar guarda as fotos'
    Instalar
    Rodar $exe '--silencioso'
    node testar.mjs existe
}
catch {
    Get-ChildItem "$temp\*.log", "$raiz\dados\logs\*", "$raiz\dados\armazenamento\logs\*" -ErrorAction Ignore | ForEach-Object { Write-Host "--- $_"; Get-Content $_ -Tail 60 }
    throw
}
