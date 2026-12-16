// PromoBotGT-Setup.exe: o instalador do PromoBotGT.
//
// Leva dentro o instalador.ps1 (a janela de instalação, feita com o Windows Forms
// que já vem no Windows) e o ícone. Copia os dois para a pasta temporária e abre
// a janela, sem nenhuma janela preta. Quem baixa o PromoBotGT e o Node.js é o
// instalador.ps1. Para gerar de novo: veja instalador/LEIA-ME.md
package main

import (
	_ "embed"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

//go:embed instalador.ps1
var script []byte

//go:embed promobotgt.ico
var icone []byte

const criarSemJanela = 0x08000000 // CREATE_NO_WINDOW

func aviso(texto string) {
	msg := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(texto)
	c, _ := syscall.UTF16PtrFromString("PromoBotGT")
	msg.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x10) // MB_ICONERROR
}

func main() {
	pasta, err := os.MkdirTemp("", "PromoBotGT-Setup-")
	if err != nil {
		aviso("Não deu para preparar a instalação:\n\n" + err.Error())
		return
	}
	ps1 := filepath.Join(pasta, "instalador.ps1")
	if err := os.WriteFile(ps1, script, 0o644); err != nil {
		aviso("Não deu para preparar a instalação:\n\n" + err.Error())
		return
	}
	os.WriteFile(filepath.Join(pasta, "promobotgt.ico"), icone, 0o644)

	cmd := exec.Command("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-STA", "-WindowStyle", "Hidden", "-File", ps1)
	cmd.Dir = pasta
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: criarSemJanela}
	if err := cmd.Start(); err != nil {
		aviso("Não deu para abrir o instalador:\n\n" + err.Error())
		return
	}
	cmd.Process.Release()
}
