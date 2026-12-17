// PromoBotGT.exe: abre o PromoBotGT com dois cliques, sem janela preta.
//
// Portátil: sozinho em qualquer pasta, na primeira vez ele baixa o PromoBotGT e um
// Node.js próprio para "PromoBotGT-arquivos" (ao lado dele) e depois só abre.
// Dentro da pasta do bot (ZIP/git), abre direto.
//
// Na pasta do bot, abre o ícone da bandeja (scripts\bandeja.ps1) escondido. Só
// se faltar o Node.js abre o iniciar.bat, que instala o Node e mostra o andamento.
//
// Compilar (em qualquer sistema): veja launcher/LEIA-ME.md
package main

import (
	_ "embed"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const criarSemJanela = 0x08000000 // CREATE_NO_WINDOW

// Janela de preparação do modo portátil (Windows Forms, que já vem no Windows) e o ícone.
//
//go:embed preparar.ps1
var preparar []byte

//go:embed promobotgt.ico
var icone []byte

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
	if !ehPastaDoBot(pasta) {
		// Portátil: o .exe sozinho. Os arquivos ficam em "PromoBotGT-arquivos", ao lado dele.
		base := filepath.Join(pasta, "PromoBotGT-arquivos")
		if !ehPastaDoBot(filepath.Join(base, "app")) || !existe(filepath.Join(base, "node", "node.exe")) {
			prepararPortatil(exe, base) // primeira vez: baixa tudo (com janela de progresso) e abre de novo
			return
		}
		pasta = filepath.Join(base, "app")
	}

	// Portátil: o Node.js próprio fica em ..\node (ao lado da pasta app).
	nodeProprio := filepath.Join(filepath.Dir(pasta), "node")
	if existe(filepath.Join(nodeProprio, "node.exe")) {
		os.Setenv("PATH", nodeProprio+string(os.PathListSeparator)+os.Getenv("PATH"))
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
	if pronto {
		acompanhar(cmd, filepath.Join(pasta, "data", "abrir.log"), "Não deu para abrir o PromoBotGT.")
		return
	}
	if err := cmd.Start(); err != nil {
		aviso("Não deu para abrir o PromoBotGT:\n\n" + err.Error() + "\n\nTente abrir o iniciar.bat.")
		return
	}
	cmd.Process.Release()
}

// acompanhar abre o PowerShell escondido guardando os erros num arquivo. Se ele
// fechar com erro logo no começo, mostra o erro (em vez de não acontecer nada).
// Se continuar aberto (o normal), o .exe sai e ele segue rodando sozinho.
func acompanhar(cmd *exec.Cmd, arquivoLog, titulo string) {
	os.MkdirAll(filepath.Dir(arquivoLog), 0o755)
	log, err := os.Create(arquivoLog)
	if err == nil {
		fmt.Fprintf(log, "PromoBotGT.exe %s\n%s\n\n", time.Now().Format("02/01/2006 15:04:05"), strings.Join(cmd.Args, " "))
		cmd.Stdout = log
		cmd.Stderr = log
		defer log.Close()
	}
	if err := cmd.Start(); err != nil {
		aviso(titulo + "\n\n" + err.Error() + "\n\nSe o antivírus bloqueou, libere o PromoBotGT.exe e tente de novo.")
		return
	}
	fim := make(chan error, 1)
	go func() { fim <- cmd.Wait() }()
	select {
	case err := <-fim:
		if err == nil {
			return // fechou sem erro (ex.: já estava aberto e só abriu o painel)
		}
		detalhes := ""
		if b, e := os.ReadFile(arquivoLog); e == nil {
			detalhes = string(b)
			if len(detalhes) > 1200 {
				detalhes = "..." + detalhes[len(detalhes)-1200:]
			}
		}
		aviso(titulo + "\n\n" + err.Error() + "\n\n" + detalhes + "\n\nOs detalhes ficam em:\n" + arquivoLog)
	case <-time.After(25 * time.Second):
		// Rodando normalmente: deixa seguir.
	}
}

func ehPastaDoBot(p string) bool {
	return existe(filepath.Join(p, "package.json")) && existe(filepath.Join(p, "src", "index.js"))
}

// prepararPortatil abre a janela que baixa o PromoBotGT e o Node.js para a pasta
// "PromoBotGT-arquivos" (só na primeira vez) e, no fim, abre o PromoBotGT.exe de novo.
func prepararPortatil(exe, base string) {
	tmp, err := os.MkdirTemp("", "PromoBotGT-preparar-")
	if err == nil {
		err = os.WriteFile(filepath.Join(tmp, "preparar.ps1"), preparar, 0o644)
	}
	if err != nil {
		aviso("Não deu para preparar o PromoBotGT:\n\n" + err.Error())
		return
	}
	os.WriteFile(filepath.Join(tmp, "promobotgt.ico"), icone, 0o644)
	cmd := exec.Command("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-STA", "-WindowStyle", "Hidden",
		"-File", filepath.Join(tmp, "preparar.ps1"), "-Destino", base, "-Exe", exe)
	cmd.Dir = tmp
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: criarSemJanela}
	acompanhar(cmd, filepath.Join(os.TempDir(), "PromoBotGT-preparar.log"), "Não deu para preparar o PromoBotGT.")
}
