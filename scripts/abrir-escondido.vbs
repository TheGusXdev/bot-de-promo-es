' PromoBotGT: abre o icone da bandeja (scripts\bandeja.ps1) sem mostrar janela.
' Usado pelo iniciar.bat quando o PromoBotGT.exe nao esta na pasta.
Set shell = CreateObject("WScript.Shell")
pasta = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & pasta & "\bandeja.ps1""", 0, False
