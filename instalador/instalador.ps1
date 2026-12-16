# PromoBotGT - instalador (aberto pelo PromoBotGT-Setup.exe).
# Baixa a versao mais nova do PromoBotGT (GitHub Releases) e um Node.js proprio,
# instala em %LOCALAPPDATA%\Programs\PromoBotGT (sem precisar de administrador),
# cria os atalhos e o registro em "Aplicativos instalados".
# Se ja existir um PromoBotGT em outra pasta, traz o .env, a sessao do WhatsApp (auth) e o historico (data).
param([string]$Repo = 'TheGusXdev/promobotgt')

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.Windows.Forms.Application]::EnableVisualStyles()
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$aqui = $PSScriptRoot
$destino = Join-Path $env:LOCALAPPDATA 'Programs\PromoBotGT'
$app = Join-Path $destino 'app'
$pastaNode = Join-Path $destino 'node'
$temp = Join-Path $env:TEMP ('PromoBotGT-instalando-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$jaInstalado = Test-Path (Join-Path $app 'src\index.js')
$verde = [System.Drawing.Color]::FromArgb(18, 140, 75)
$cinza = [System.Drawing.Color]::FromArgb(102, 115, 108)

# ---------- Janela ----------
$form = New-Object System.Windows.Forms.Form
$form.Text = 'Instalar o PromoBotGT'
$form.ClientSize = New-Object System.Drawing.Size(520, 350)
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.StartPosition = 'CenterScreen'
$form.BackColor = [System.Drawing.Color]::White
$form.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$arquivoIcone = Join-Path $aqui 'promobotgt.ico'
if (Test-Path $arquivoIcone) { $form.Icon = New-Object System.Drawing.Icon($arquivoIcone) }

function Novo($tipo, $x, $y, $l, $a, $texto) {
  $c = New-Object "System.Windows.Forms.$tipo"
  $c.Location = New-Object System.Drawing.Point($x, $y)
  $c.Size = New-Object System.Drawing.Size($l, $a)
  if ($texto) { $c.Text = $texto }
  $form.Controls.Add($c)
  return $c
}

$logo = Novo PictureBox 28 26 56 56
$logo.SizeMode = 'Zoom'
if (Test-Path $arquivoIcone) { $logo.Image = (New-Object System.Drawing.Icon($arquivoIcone, 256, 256)).ToBitmap() }
$nome = Novo Label 96 24 380 36 'PromoBotGT'
$nome.Font = New-Object System.Drawing.Font('Segoe UI', 18, [System.Drawing.FontStyle]::Bold)
$autor = Novo Label 99 60 380 22 'desenvolvido por GT'
$autor.ForeColor = $cinza

$textoInfo = if ($jaInstalado) {
  'O PromoBotGT já está instalado. Instalar de novo atualiza para a versão mais nova e mantém suas configurações e o WhatsApp conectado.'
} else {
  'Promoções da Shopee, AliExpress e Mercado Livre no seu Canal do WhatsApp, no automático. O instalador baixa tudo o que precisa da internet.'
}
$info = Novo Label 28 100 464 48 $textoInfo
$pasta = Novo Label 28 152 464 20 "Pasta: $destino"
$pasta.ForeColor = $cinza
$pasta.Font = New-Object System.Drawing.Font('Segoe UI', 8.5)
$chkArea = Novo CheckBox 28 182 464 24 'Criar atalho na Área de Trabalho'
$chkArea.Checked = $true
$chkAbrir = Novo CheckBox 28 208 464 24 'Abrir o PromoBotGT ao terminar'
$chkAbrir.Checked = $true
$barra = Novo ProgressBar 28 248 464 14
$barra.Visible = $false
$status = Novo Label 28 266 464 22 ''
$status.ForeColor = $cinza
$btnCancelar = Novo Button 284 300 100 34 'Cancelar'
$btnInstalar = Novo Button 392 300 100 34 $(if ($jaInstalado) { 'Reinstalar' } else { 'Instalar' })
$btnInstalar.BackColor = $verde
$btnInstalar.ForeColor = [System.Drawing.Color]::White
$btnInstalar.FlatStyle = 'Flat'
$btnInstalar.FlatAppearance.BorderSize = 0
$form.AcceptButton = $btnInstalar
$form.CancelButton = $btnCancelar

function Mostrar($texto, $porcento) {
  $status.Text = $texto
  if ($null -ne $porcento) { $barra.Value = [Math]::Max(0, [Math]::Min(100, [int]$porcento)) }
  [System.Windows.Forms.Application]::DoEvents()
}
function Caixa($texto, $botoes = 'OK', $icone = 'Information') {
  return [System.Windows.Forms.MessageBox]::Show($form, $texto, 'PromoBotGT',
    [System.Windows.Forms.MessageBoxButtons]::$botoes, [System.Windows.Forms.MessageBoxIcon]::$icone)
}

# Roda um bloco sem travar a janela (descompactar e copiar demoram).
function Em-Segundo-Plano([scriptblock]$bloco, [object[]]$argumentos = @()) {
  $ps = [PowerShell]::Create()
  [void]$ps.AddScript($bloco)
  foreach ($a in $argumentos) { [void]$ps.AddArgument($a) }
  $h = $ps.BeginInvoke()
  while (-not $h.IsCompleted) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 50 }
  try { return $ps.EndInvoke($h) } finally { $ps.Dispose() }
}

# Baixa um arquivo mostrando o andamento na barra (de $de% ate $ate%).
function Baixar($url, $arquivo, $texto, $de, $ate) {
  $wc = New-Object System.Net.WebClient
  $wc.Headers.Add('User-Agent', 'PromoBotGT-Setup')
  $tarefa = $wc.DownloadFileTaskAsync($url, $arquivo)
  $total = 0
  while (-not $tarefa.IsCompleted) {
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 100
    if (-not $total) { try { $total = [long]$wc.ResponseHeaders['Content-Length'] } catch {} }
    $feito = 0
    if (Test-Path $arquivo) { $feito = (Get-Item $arquivo).Length }
    $mb = [Math]::Round($feito / 1MB, 1)
    if ($total -gt 0) {
      Mostrar ("$texto ($mb de " + [Math]::Round($total / 1MB, 1) + ' MB)') ($de + ($ate - $de) * $feito / $total)
    } else {
      Mostrar "$texto ($mb MB)" $null
    }
  }
  if ($tarefa.IsFaulted) { throw $tarefa.Exception.InnerException }
}

# Versao mais nova publicada (ex.: v1.0.0). Sem nenhuma: $null (usa a main).
function Versao-Mais-Nova {
  try {
    $req = [System.Net.HttpWebRequest]::Create("https://github.com/$Repo/releases/latest")
    $req.AllowAutoRedirect = $false
    $req.UserAgent = 'PromoBotGT-Setup'
    $resp = $req.GetResponse()
    $local = $resp.Headers['Location']
    $resp.Close()
    if ($local -match '/releases/tag/([^/?#]+)') { return [uri]::UnescapeDataString($Matches[1]) }
  } catch {}
  return $null
}

# Pasta de um PromoBotGT que ja existe neste computador (para trazer o WhatsApp e as configuracoes).
function Pasta-Antiga {
  $eBot = { param($p) $p -and (Test-Path (Join-Path $p 'src\index.js')) -and ($p.TrimEnd('\') -ne $app.TrimEnd('\')) }
  try {
    $e = Invoke-RestMethod -Uri 'http://localhost:3000/api/estado' -TimeoutSec 3
    if (& $eBot $e.servidor.pasta) { return $e.servidor.pasta }
  } catch {}
  $inicializar = [Environment]::GetFolderPath('Startup')
  foreach ($n in 'PromoBotGT.vbs', 'PromoBotGT.cmd', 'PromoZap.cmd', 'Bot de Promocoes.cmd') {
    $f = Join-Path $inicializar $n
    if (-not (Test-Path $f)) { continue }
    $t = Get-Content $f -Raw -ErrorAction SilentlyContinue
    if ($t -match 'cd /d "([^"]+)"' -or $t -match 'CurrentDirectory = "([^"]+)"') {
      if (& $eBot $Matches[1]) { return $Matches[1] }
    }
  }
  $bases = @("$env:USERPROFILE\Downloads", [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('MyDocuments'), $env:USERPROFILE)
  $achados = foreach ($b in $bases) {
    if (-not (Test-Path $b)) { continue }
    Get-ChildItem $b -Directory -ErrorAction SilentlyContinue | ForEach-Object {
      $_; Get-ChildItem $_.FullName -Directory -ErrorAction SilentlyContinue
    } | Where-Object { & $eBot $_.FullName }
  }
  # Prefere a que tem a sessao do WhatsApp (auth) e a usada por ultimo.
  $melhor = $achados | Sort-Object @{ Expression = { Test-Path (Join-Path $_.FullName 'auth') }; Descending = $true }, @{ Expression = { $_.LastWriteTime }; Descending = $true } | Select-Object -First 1
  if ($melhor) { return $melhor.FullName }
  return $null
}

# Fecha um PromoBotGT aberto (mantendo o WhatsApp conectado) e espera soltar a porta.
function Fechar-PromoBotGT {
  try {
    Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/encerrar' -ContentType 'application/json' -Body '{"desconectar":false}' -TimeoutSec 5 | Out-Null
  } catch { return }
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    [System.Windows.Forms.Application]::DoEvents()
    try { Invoke-RestMethod -Uri 'http://localhost:3000/api/estado' -TimeoutSec 1 | Out-Null } catch { break }
  }
  Start-Sleep -Seconds 2
}

function Criar-Atalho($caminho, $alvo, $argumentos = '') {
  $shell = New-Object -ComObject WScript.Shell
  $lnk = $shell.CreateShortcut($caminho)
  $lnk.TargetPath = $alvo
  $lnk.Arguments = $argumentos
  $lnk.WorkingDirectory = $app
  $lnk.IconLocation = (Join-Path $app 'assets\promobotgt.ico') + ',0'
  $lnk.Description = 'PromoBotGT - promoções no seu Canal do WhatsApp'
  $lnk.Save()
}

function Instalar {
  New-Item -ItemType Directory -Force -Path $temp, $destino | Out-Null

  # 1. Versao do PromoBotGT
  Mostrar 'Procurando a versão mais nova...' 2
  $tag = Versao-Mais-Nova
  $ref = if ($tag) { "refs/tags/$tag" } else { 'refs/heads/main' }
  $zipApp = Join-Path $temp 'app.zip'
  Baixar "https://codeload.github.com/$Repo/zip/$ref" $zipApp 'Baixando o PromoBotGT...' 4 20

  # 2. Node.js proprio (so se ainda nao tiver um)
  if (-not (Test-Path (Join-Path $pastaNode 'node.exe'))) {
    Mostrar 'Procurando o Node.js...' 22
    $lista = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json' -TimeoutSec 20
    $arq = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64-zip' } else { 'win-x64-zip' }
    $versao = $lista | Where-Object { $_.lts -and $_.files -contains $arq } | Select-Object -First 1
    if (-not $versao) { throw 'Não achei uma versão do Node.js para este computador.' }
    $sufixo = $arq.Replace('-zip', '')
    $zipNode = Join-Path $temp 'node.zip'
    Baixar "https://nodejs.org/dist/$($versao.version)/node-$($versao.version)-$sufixo.zip" $zipNode "Baixando o Node.js $($versao.version)..." 24 62
    Mostrar 'Instalando o Node.js...' 64
    Em-Segundo-Plano {
      param($zip, $temp, $pastaNode)
      $ErrorActionPreference = 'Stop'
      $x = Join-Path $temp 'node'
      [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $x)
      $interna = Get-ChildItem $x -Directory | Select-Object -First 1
      if (Test-Path $pastaNode) { Remove-Item $pastaNode -Recurse -Force }
      Move-Item $interna.FullName $pastaNode
    } @($zipNode, $temp, $pastaNode) | Out-Null
  }

  # 3. Fecha o PromoBotGT aberto e descobre a instalacao antiga
  Mostrar 'Conferindo se o PromoBotGT já está aberto...' 70
  $antiga = if (-not (Test-Path (Join-Path $app 'auth'))) { Pasta-Antiga } else { $null }
  Fechar-PromoBotGT

  # 4. Arquivos do PromoBotGT (mantem .env, auth, data e node_modules de uma instalacao anterior)
  Mostrar 'Instalando o PromoBotGT...' 74
  $arquivos = Em-Segundo-Plano {
    param($zip, $temp, $app)
    $ErrorActionPreference = 'Stop'
    $x = Join-Path $temp 'app'
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $x)
    $origem = (Get-ChildItem $x -Directory | Select-Object -First 1).FullName
    New-Item -ItemType Directory -Force -Path $app | Out-Null
    $manter = @('.env', 'auth', 'data', 'node_modules', 'promobotgt.conf', 'promozap.conf')
    foreach ($item in Get-ChildItem $origem -Force) {
      if ($manter -contains $item.Name) { continue }
      $para = Join-Path $app $item.Name
      if ($item.PSIsContainer -and (Test-Path $para)) { Remove-Item $para -Recurse -Force }
      Copy-Item $item.FullName $para -Recurse -Force
    }
    # Lista dos arquivos da versao (o atualizador usa para apagar o que sair nas proximas)
    $base = $origem.TrimEnd('\') + '\'
    Get-ChildItem $origem -Recurse -File -Force | ForEach-Object { $_.FullName.Substring($base.Length).Replace('\', '/') }
  } @($zipApp, $temp, $app)

  # 5. Traz o WhatsApp e as configuracoes da instalacao antiga
  if ($antiga) {
    Mostrar 'Trazendo o seu WhatsApp e as suas configurações...' 80
    foreach ($n in '.env', 'auth', 'data') {
      $de = Join-Path $antiga $n
      if (-not (Test-Path $de)) { continue }
      $para = Join-Path $app $n
      if (Test-Path $para) { Remove-Item $para -Recurse -Force }
      Copy-Item $de $para -Recurse -Force
    }
    Remove-Item (Join-Path $app 'data\versao.json'), (Join-Path $app 'data\painel.json') -Force -ErrorAction SilentlyContinue
  }
  if (-not (Test-Path (Join-Path $app '.env'))) { Copy-Item (Join-Path $app '.env.example') (Join-Path $app '.env') }
  New-Item -ItemType Directory -Force -Path (Join-Path $app 'data') | Out-Null
  $versaoJson = @{ tag = $tag; quando = (Get-Date).ToString('o'); arquivos = @($arquivos) } | ConvertTo-Json -Compress
  [System.IO.File]::WriteAllText((Join-Path $app 'data\versao.json'), $versaoJson)

  # 6. Dependencias (npm do Node.js proprio, escondido)
  Mostrar 'Preparando os arquivos (pode levar um minuto)...' 84
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $env:ComSpec
  $psi.Arguments = '/d /c ""' + (Join-Path $pastaNode 'npm.cmd') + '" install --omit=dev --omit=optional --no-fund --no-audit --loglevel=error"'
  $psi.WorkingDirectory = $app
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.EnvironmentVariables['PATH'] = "$pastaNode;" + $env:PATH
  $p = [System.Diagnostics.Process]::Start($psi)
  while (-not $p.HasExited) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 100 }
  if (-not (Test-Path (Join-Path $app 'node_modules\baileys'))) { throw 'Não deu para baixar os arquivos do PromoBotGT (npm). Confira a internet e tente de novo.' }

  # 7. Atalhos
  Mostrar 'Criando os atalhos...' 94
  $exe = Join-Path $app 'PromoBotGT.exe'
  Criar-Atalho (Join-Path ([Environment]::GetFolderPath('Programs')) 'PromoBotGT.lnk') $exe
  if ($chkArea.Checked) { Criar-Atalho (Join-Path ([Environment]::GetFolderPath('Desktop')) 'PromoBotGT.lnk') $exe }
  # Ja abria junto com o Windows? Continua, agora pela instalacao nova.
  $inicializar = [Environment]::GetFolderPath('Startup')
  $antigos = 'PromoBotGT.cmd', 'PromoBotGT.vbs', 'PromoZap.cmd', 'Bot de Promocoes.cmd' | ForEach-Object { Join-Path $inicializar $_ } | Where-Object { Test-Path $_ }
  if ($antigos) {
    $antigos | Remove-Item -Force
    $vbs = "Set shell = CreateObject(""WScript.Shell"")`r`nshell.CurrentDirectory = ""$app""`r`nshell.Run """"""$exe"""" --inicio"", 0, False`r`n"
    [System.IO.File]::WriteAllText((Join-Path $inicializar 'PromoBotGT.vbs'), $vbs, [System.Text.Encoding]::Unicode)
  }

  # 8. "Aplicativos instalados" (com Desinstalar)
  $chave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PromoBotGT'
  New-Item -Path $chave -Force | Out-Null
  $tamanho = [int]((Get-ChildItem $destino -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum / 1KB)
  $valores = @{
    DisplayName = 'PromoBotGT'; Publisher = 'GT'; DisplayIcon = (Join-Path $app 'assets\promobotgt.ico')
    DisplayVersion = $(if ($tag) { $tag.TrimStart('v') } else { '0' }); InstallLocation = $destino
    UninstallString = """$exe"" --desinstalar"; URLInfoAbout = "https://github.com/$Repo"
  }
  foreach ($k in $valores.Keys) { Set-ItemProperty -Path $chave -Name $k -Value $valores[$k] }
  foreach ($k in 'NoModify', 'NoRepair') { Set-ItemProperty -Path $chave -Name $k -Value 1 -Type DWord }
  Set-ItemProperty -Path $chave -Name 'EstimatedSize' -Value $tamanho -Type DWord
  @{ versao = $tag; pasta = $destino; quando = (Get-Date).ToString('o') } | ConvertTo-Json | Set-Content (Join-Path $destino 'instalacao.json') -Encoding UTF8

  Mostrar $(if ($antiga) { "Pronto! O PromoBotGT foi instalado e trouxe as configurações de: $antiga" } else { 'Pronto! O PromoBotGT foi instalado.' }) 100
  return $antiga
}

$script:instalado = $false
$btnCancelar.add_Click({ $form.Close() })
$btnInstalar.add_Click({
  if ($script:instalado) {
    if ($chkAbrir.Checked) { Start-Process (Join-Path $app 'PromoBotGT.exe') -WorkingDirectory $app }
    $form.Close()
    return
  }
  foreach ($c in $btnInstalar, $btnCancelar, $chkArea) { $c.Enabled = $false }
  $barra.Visible = $true
  try {
    $antiga = Instalar
    $script:instalado = $true
    $btnInstalar.Text = 'Concluir'
    $btnInstalar.Enabled = $true
    $form.AcceptButton = $btnInstalar
    if ($antiga) {
      $info.Text = "Tudo certo! Suas configurações e o WhatsApp vieram da pasta antiga. Depois de conferir que está funcionando, pode apagar a pasta antiga."
    } else {
      $info.Text = 'Tudo certo! Daqui em diante, abra o PromoBotGT pelo atalho na Área de Trabalho ou no Menu Iniciar.'
    }
  } catch {
    Mostrar 'A instalação não terminou.' 0
    Caixa ("Não deu para instalar o PromoBotGT:`n`n" + $_.Exception.Message + "`n`nConfira a internet e tente de novo.") 'OK' 'Error' | Out-Null
    foreach ($c in $btnInstalar, $btnCancelar, $chkArea) { $c.Enabled = $true }
  }
})

[void]$form.ShowDialog()
Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
