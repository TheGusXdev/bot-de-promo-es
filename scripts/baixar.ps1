# PromoBotGT para Windows: baixa e prepara tudo, sem .exe.
# Cole no PowerShell (tecla Windows, digite PowerShell, Enter):
#   irm https://raw.githubusercontent.com/TheGusXdev/promobotgt/main/scripts/baixar.ps1 | iex
# Coloca o PromoBotGT (com um Node.js so dele) em C:\Users\<voce>\PromoBotGT e cria
# o atalho "PromoBotGT" na Area de Trabalho e no menu Iniciar. Nada e instalado no Windows.
# (So letras sem acento neste arquivo: ele roda pelo "irm | iex".)

& {
  $ErrorActionPreference = 'Stop'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $repo = 'TheGusXdev/promobotgt'
  $base = "https://raw.githubusercontent.com/$repo/main"
  $destino = Join-Path $env:USERPROFILE 'PromoBotGT'
  $app = Join-Path $destino 'app'

  Write-Host ''
  Write-Host '  PromoBotGT' -ForegroundColor Green
  Write-Host "  Preparando em $destino ..."

  # 1. A janela de preparacao (a mesma do modo portatil) e o icone
  $temp = Join-Path $env:TEMP ('PromoBotGT-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  New-Item -ItemType Directory -Force -Path $temp, $destino | Out-Null
  $wc = New-Object System.Net.WebClient
  $wc.Headers.Add('User-Agent', 'PromoBotGT')
  $wc.DownloadFile("$base/launcher/preparar.ps1", (Join-Path $temp 'preparar.ps1'))
  $wc.DownloadFile("$base/assets/promobotgt.ico", (Join-Path $temp 'promobotgt.ico'))
  Copy-Item (Join-Path $temp 'promobotgt.ico') (Join-Path $destino 'promobotgt.ico') -Force

  # 2. Atalhos "PromoBotGT" (Area de Trabalho e menu Iniciar): abrem o icone perto do relogio, sem janela
  $shell = New-Object -ComObject WScript.Shell
  $atalhos = @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'PromoBotGT.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'PromoBotGT.lnk')
  )
  foreach ($caminho in $atalhos) {
    $a = $shell.CreateShortcut($caminho)
    $a.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
    $a.Arguments = '"' + (Join-Path $app 'scripts\abrir-escondido.vbs') + '"'
    $a.WorkingDirectory = $app
    $a.IconLocation = (Join-Path $destino 'promobotgt.ico') + ',0'
    $a.Description = 'PromoBotGT'
    $a.Save()
  }

  # 3. Baixa o PromoBotGT e o Node.js (janela com o andamento) e abre pelo atalho no fim
  Write-Host '  Abrindo a janela de preparacao...'
  $p = Start-Process powershell.exe -PassThru -WindowStyle Hidden -ArgumentList @(
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', "`"$(Join-Path $temp 'preparar.ps1')`"",
    '-Destino', "`"$destino`"", '-Exe', "`"$($atalhos[0])`""
  )
  $p.WaitForExit()  # so esta janela (o -Wait esperaria tambem o bot, que fica aberto)
  Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
  if (Test-Path (Join-Path $app 'src\index.js')) {
    Write-Host '  Pronto! Para abrir outro dia, use o atalho PromoBotGT na Area de Trabalho.' -ForegroundColor Green
  } else {
    Write-Host '  Nao terminou de preparar. Rode o comando de novo.' -ForegroundColor Yellow
  }
  Write-Host ''
}
