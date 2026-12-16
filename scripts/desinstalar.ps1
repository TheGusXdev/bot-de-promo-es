# PromoBotGT - desinstalador.
# Aberto por "Aplicativos instalados > PromoBotGT > Desinstalar" (PromoBotGT.exe --desinstalar),
# a partir de uma copia na pasta temporaria.
# Mantem o promobotgt.conf (pasta do usuario): instalando de novo, as configuracoes voltam sozinhas.
param([Parameter(Mandatory = $true)][string]$Instalacao)

Add-Type -AssemblyName System.Windows.Forms
$titulo = 'PromoBotGT'
$dono = New-Object System.Windows.Forms.Form
$dono.TopMost = $true

function Caixa($texto, $botoes = 'OK', $icone = 'Information') {
  return [System.Windows.Forms.MessageBox]::Show($dono, $texto, $titulo,
    [System.Windows.Forms.MessageBoxButtons]::$botoes, [System.Windows.Forms.MessageBoxIcon]::$icone)
}

# Seguranca: so apaga uma pasta que seja mesmo uma instalacao do PromoBotGT.
if (-not (Test-Path (Join-Path $Instalacao 'app\src\index.js')) -or -not (Test-Path (Join-Path $Instalacao 'instalacao.json'))) {
  Caixa "Não encontrei uma instalação do PromoBotGT em:`n$Instalacao" 'OK' 'Warning' | Out-Null
  exit 1
}

$texto = "Desinstalar o PromoBotGT deste computador?`n`nO WhatsApp do bot será desconectado. Suas configurações (chaves das lojas, canal, chamadas) continuam guardadas no arquivo promobotgt.conf, na sua pasta de usuário: se instalar de novo, elas voltam sozinhas."
if ((Caixa $texto 'YesNo' 'Question') -ne 'Yes') { exit 0 }

# 1. Fecha o PromoBotGT, se estiver aberto (desconectando o WhatsApp).
$url = 'http://localhost:3000'
try { $url = (Get-Content (Join-Path $Instalacao 'app\data\painel.json') -Raw | ConvertFrom-Json).url } catch {}
try {
  Invoke-RestMethod -Method Post -Uri "$url/api/encerrar" -ContentType 'application/json' -Body '{"desconectar":true}' -TimeoutSec 5 | Out-Null
  Start-Sleep -Seconds 6
} catch {}
# Garante que nada da pasta continua rodando (node e a bandeja).
$alvo = $Instalacao.TrimEnd('\') + '\'
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.ProcessId -ne $PID -and (($_.ExecutablePath -and $_.ExecutablePath.StartsWith($alvo, 'OrdinalIgnoreCase')) -or ($_.CommandLine -and $_.CommandLine.IndexOf($alvo, [StringComparison]::OrdinalIgnoreCase) -ge 0)) } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1

# 2. Atalhos (Menu Iniciar, Area de Trabalho e "abrir junto com o Windows").
$atalhos = @(
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'PromoBotGT.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'PromoBotGT.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Startup')) 'PromoBotGT.vbs'),
  (Join-Path ([Environment]::GetFolderPath('Startup')) 'PromoBotGT.cmd')
)
foreach ($a in $atalhos) {
  if (-not (Test-Path $a)) { continue }
  # So apaga o "abrir com o Windows" se ele for desta instalacao.
  if ($a -like '*Startup*') {
    $conteudo = Get-Content $a -Raw -ErrorAction SilentlyContinue
    if ($conteudo -and $conteudo.IndexOf($Instalacao, [StringComparison]::OrdinalIgnoreCase) -lt 0) { continue }
  }
  Remove-Item $a -Force -ErrorAction SilentlyContinue
}

# 3. Registro de "Aplicativos instalados".
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PromoBotGT' -Recurse -Force -ErrorAction SilentlyContinue

# 4. A pasta (tenta algumas vezes: o Windows pode demorar a soltar os arquivos).
for ($i = 0; $i -lt 5 -and (Test-Path $Instalacao); $i++) {
  Remove-Item $Instalacao -Recurse -Force -ErrorAction SilentlyContinue
  if (Test-Path $Instalacao) { Start-Sleep -Seconds 2 }
}

if (Test-Path $Instalacao) {
  Caixa "O PromoBotGT foi desinstalado, mas alguns arquivos ficaram em:`n$Instalacao`n`nPode apagar essa pasta depois de reiniciar o computador." 'OK' 'Warning' | Out-Null
} else {
  Caixa 'O PromoBotGT foi desinstalado.' | Out-Null
}
