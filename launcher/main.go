// PromoBotGT.exe: abre o PromoBotGT com dois cliques, sem janela preta.
//
// Fica na pasta do bot. Se já estiver tudo instalado, abre direto o ícone da
// bandeja (scripts\bandeja.ps1) escondido. Na primeira vez (ou se faltar o
// Node.js ou as dependências), abre o iniciar.bat, que instala tudo e mostra
// o andamento.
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

	inicio := false // aberto junto com o Windows: sem navegador e sem pergunta de atualização
	for _, a := range os.Args[1:] {
		if strings.EqualFold(a, "--inicio") {
			inicio = true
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

	_, semNode := exec.LookPath("node")
	// Aberto pelo próprio iniciar.bat (que acabou de instalar tudo): vai direto para a bandeja.
	pronto := os.Getenv("PROMOBOTGT_INICIAR_BAT") == "1" || semNode == nil &&
		existe(filepath.Join(pasta, "node_modules", "baileys")) &&
		existe(filepath.Join(pasta, ".env")) &&
		existe(filepath.Join(pasta, "scripts", "bandeja.ps1"))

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
