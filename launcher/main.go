// PromoBotGT.exe: abre o PromoBotGT com dois cliques, sem janela preta.
//
// Fica na pasta do bot e abre direto o ícone da bandeja (scripts\bandeja.ps1),
// escondido. Só se faltar o Node.js abre o iniciar.bat, que instala o Node e
// mostra o andamento.
//
// Compilar (em qualquer sistema): veja launcher/LEIA-ME.md
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const criarSemJanela = 0x08000000 // CREATE_NO_WINDOW

func aviso(texto string) {
	user32 := syscall.NewLazyDLL("user32.dll")
	msg := user32.NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(texto)
	c, _ := syscall.UTF16PtrFromString("PromoBotGT")
	msg.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x30) // MB_ICONWARNING
}

func existe(caminho string) bool {
	_, err := os.Stat(caminho)
	return err == nil
}

func main() {
	exe, err := os.Executable()
	if err != nil {
		aviso("Não deu para descobrir a pasta do PromoBotGT.")
		return
	}
	pasta := filepath.Dir(exe)
	if !existe(filepath.Join(pasta, "package.json")) || !existe(filepath.Join(pasta, "src", "index.js")) {
		aviso("O PromoBotGT.exe precisa ficar DENTRO da pasta do bot.\n\nBaixe o projeto inteiro (Download ZIP), extraia e abra o PromoBotGT.exe que está dentro da pasta.")
		return
	}

	// Instalado pelo PromoBotGT-Setup.exe: o Node.js próprio fica em ..\node (ao lado da pasta app).
	nodeProprio := filepath.Join(filepath.Dir(pasta), "node")
	if existe(filepath.Join(nodeProprio, "node.exe")) {
		os.Setenv("PATH", nodeProprio+string(os.PathListSeparator)+os.Getenv("PATH"))
	}

	inicio := false // aberto junto com o Windows: sem navegador e sem pergunta de atualização
	for _, a := range os.Args[1:] {
		if strings.EqualFold(a, "--inicio") {
			inicio = true
		}
		if strings.EqualFold(a, "--desinstalar") {
			desinstalar(pasta)
			return
		}
	}
	env := os.Environ()
	if inicio {
		env = append(env, "ABRIR_NAVEGADOR=false")
	}

	// Atualização trouxe um iniciar.bat novo? Troca agora.
	if existe(filepath.Join(pasta, "iniciar.bat.novo")) {
		os.Rename(filepath.Join(pasta, "iniciar.bat.novo"), filepath.Join(pasta, "iniciar.bat"))
	}

	// Só precisa do iniciar.bat (com janela) se faltar o Node.js, que ele instala.
	// O resto (dependências, .env) a bandeja prepara escondida, com aviso no canto da tela.
	_, semNode := exec.LookPath("node")
	pronto := os.Getenv("PROMOBOTGT_INICIAR_BAT") == "1" ||
		semNode == nil && existe(filepath.Join(pasta, "scripts", "bandeja.ps1"))

	var cmd *exec.Cmd
	if pronto {
		cmd = exec.Command("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden",
			"-File", filepath.Join(pasta, "scripts", "bandeja.ps1"))
		cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: criarSemJanela}
	} else {
		// Primeira vez: o iniciar.bat instala o que falta (mostrando o andamento) e abre a bandeja.
		cmd = exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "cmd.exe"), "/c", filepath.Join(pasta, "iniciar.bat"))
	}
	cmd.Dir = pasta
	cmd.Env = env
	if err := cmd.Start(); err != nil {
		aviso("Não deu para abrir o PromoBotGT:\n\n" + err.Error() + "\n\nTente abrir o iniciar.bat.")
		return
	}
	cmd.Process.Release()
}

// desinstalar abre o desinstalador (Aplicativos instalados > PromoBotGT > Desinstalar).
// Ele roda de uma cópia na pasta temporária, porque apaga a pasta do PromoBotGT.
func desinstalar(pasta string) {
	script, err := os.ReadFile(filepath.Join(pasta, "scripts", "desinstalar.ps1"))
	if err != nil {
		aviso("Não achei o desinstalador (scripts\\desinstalar.ps1).")
		return
	}
	copia := filepath.Join(os.TempDir(), "PromoBotGT-desinstalar.ps1")
	if err := os.WriteFile(copia, script, 0o644); err != nil {
		aviso("Não deu para abrir o desinstalador:\n\n" + err.Error())
		return
	}
	cmd := exec.Command("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden",
		"-File", copia, "-Instalacao", filepath.Dir(pasta))
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: criarSemJanela}
	cmd.Dir = os.TempDir()
	if err := cmd.Start(); err != nil {
		aviso("Não deu para abrir o desinstalador:\n\n" + err.Error())
		return
	}
	cmd.Process.Release()
}
