import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { gravarLog } from '../sistema/log.js';
import { buscarTodasAsOfertas } from '../lojas/index.js';
import { filtrarOfertas } from './filtro.js';
import { formatarMensagem, sortearChamada } from './mensagem.js';
import { HistoricoEnvios } from './historico.js';
import { gerarSelos } from './selos.js';
import { FilaAprovacao } from './fila.js';
import { FilaEnvio } from './programadas.js';
import { opcoesMensagem } from './modelos.js';
import { termosDeTudo } from './categorias.js';
import { dentroDoHorario, textoHorario } from './horario.js';
import { destinos, destinosDaOferta, problemaParaPostar, publicar } from './publicar.js';
import { termosDosDestinos, girar } from './temas.js';

const MAX_MENSAGENS = 300;
const MAX_LOG = 200;

/**
 * O que pesquisar nesta rodada.
 * - Busca inteligente: só os temas dos canais e grupos (se algum recebe "de tudo", busca de tudo).
 * - "De tudo": categorias variadas + temas dos destinos.
 * - "Só o que eu escolher": categorias marcadas + palavras-chave.
 */
export function termosDaRodada(listaDestinos, rodada, avisar = () => {}) {
  const filtros = listaDestinos.map((d) => d.filtro);
  const temTema = (f) => f?.temas?.length || f?.palavras?.length;
  const recebeTudo = filtros.some((f) => !temTema(f));
  const dosDestinos = termosDosDestinos(filtros);
  if (config.buscaInteligente) {
    if (dosDestinos.length && !recebeTudo) return girar(dosDestinos, rodada, 6);
    avisar(dosDestinos.length
      ? '🧠 Busca inteligente: algum canal ou grupo recebe "de tudo", então a busca também é de tudo.'
      : '🧠 Busca inteligente: nenhum canal ou grupo tem tema escolhido, então a busca é de tudo.');
    return [...new Set([...termosDeTudo(rodada), ...girar(dosDestinos, rodada, 3)])];
  }
  if (config.buscaModo === 'palavras') {
    const dasCategorias = termosDosDestinos([{ temas: config.buscaTemas ?? [] }]);
    const termos = [...new Set([...config.palavrasChave, ...girar(dasCategorias, rodada, 6)])];
    return termos.length ? termos : termosDeTudo(rodada);
  }
  const extras = girar(dosDestinos, rodada, recebeTudo ? 3 : 5);
  const temTemaAlgum = filtros.some(temTema);
  return [...new Set([...(temTemaAlgum && !recebeTudo ? [''] : termosDeTudo(rodada)), ...extras])];
}

/**
 * O "motor" do bot: faz as rodadas (buscar → filtrar → escrever → publicar),
 * guarda o histórico de mensagens e pode ser ligado/pausado pelo painel.
 */
export class Bot {
  constructor({ whatsapp, pastaDados = 'data' } = {}) {
    this.whatsapp = whatsapp; // pode ser null no teste seco
    this.historico = new HistoricoEnvios(path.join(pastaDados, 'enviados.json'));
    this.arquivoMensagens = path.join(pastaDados, 'mensagens.json');
    this.fila = new FilaAprovacao(path.join(pastaDados, 'fila.json'));
    this.programadas = new FilaEnvio(path.join(pastaDados, 'programadas.json'));
    this.relogioEnvio = null; // confere a fila de envio de tempos em tempos
    this.proximoEnvio = 0; // quando pode sair o próximo post
    this.enviando = false;
    this.pausado = false; // pausado = parado, mas guardando a fila para continuar
    this.mensagens = this.lerMensagens();
    this.log = [];
    this.timer = null;
    this.rodando = false; // true enquanto uma rodada está em andamento
    this.contadorRodadas = Math.floor(Math.random() * 100); // para girar as categorias
    this.ultimaRodada = null;
    this.proximaRodada = null;
  }

  get ligado() {
    return this.timer !== null;
  }

  /** ligado | pausado | desligado */
  get estado() {
    return this.timer ? 'ligado' : this.pausado ? 'pausado' : 'desligado';
  }

  registrarLog(texto, nivel = 'info') {
    const linha = { quando: Date.now(), nivel, texto };
    this.log.unshift(linha);
    this.log.length = Math.min(this.log.length, MAX_LOG);
    gravarLog('bot', texto, nivel);
  }

  /** Liga o bot. Se estava pausado, continua de onde parou (mesma fila, mesma próxima busca). */
  ligar() {
    if (this.timer) return;
    const continuando = this.pausado;
    this.pausado = false;
    if (continuando) {
      this.registrarLog('▶ Bot continuando de onde parou.');
      this.agendar(Math.max(0, this.restanteRodada ?? 0));
      if (this.restanteEnvio) this.proximoEnvio = Date.now() + this.restanteEnvio;
    } else {
      this.registrarLog(`▶ Bot ligado. Buscando promoções a cada ${config.intervaloMinutos} min.`);
      this.agendar(0);
    }
    this.relogioEnvio = setInterval(() => this.conferirFila(), 10 * 1000);
  }

  /** Pausa: para de buscar e de postar, mas guarda a fila de envio para continuar depois. */
  pausar() {
    if (!this.timer) return;
    this.restanteRodada = this.proximaRodada ? this.proximaRodada - Date.now() : 0;
    this.restanteEnvio = Math.max(0, this.proximoEnvio - Date.now());
    this.parar();
    this.pausado = true;
    this.registrarLog('⏸ Bot pausado. A fila de envio fica guardada.');
  }

  /** Desliga: para tudo e esvazia a fila de envio. Na próxima vez começa do zero. */
  desligar() {
    const tinha = this.programadas.tamanho;
    this.parar();
    this.pausado = false;
    this.restanteRodada = this.restanteEnvio = null;
    this.proximoEnvio = 0;
    this.programadas.limpar();
    this.registrarLog(`⏹ Bot desligado.${tinha ? ` ${tinha} oferta(s) saíram da fila de envio.` : ''}`);
  }

  parar() {
    clearTimeout(this.timer);
    clearInterval(this.relogioEnvio);
    this.timer = null;
    this.relogioEnvio = null;
    this.proximaRodada = null;
  }

  agendar(ms) {
    clearTimeout(this.timer);
    this.proximaRodada = Date.now() + ms;
    this.timer = setTimeout(async () => {
      await this.rodada().catch((e) => this.registrarLog(`Erro na rodada: ${e.message}`, 'erro'));
      if (this.timer) this.agendar(config.intervaloMinutos * 60 * 1000);
    }, ms);
  }

  /** Uma rodada completa. Pode ser chamada pelo timer ou pelo botão "Rodar agora". */
  async rodada({ lojas } = {}) {
    if (this.rodando) return this.registrarLog('Já existe uma rodada em andamento.');
    this.rodando = true;
    try {
      const modoTeste = config.dryRun;
      if (!modoTeste) {
        const problema = problemaParaPostar(this.whatsapp);
        if (problema) return this.registrarLog(`${problema[0].toUpperCase()}${problema.slice(1)}: rodada pulada.`, 'erro');
        if (!dentroDoHorario()) return this.registrarLog(`🌙 Fora do horário de postar (${textoHorario()}): rodada pulada.`);
      }

      // Ofertas de exemplo são falsas: nunca vão para o canal de verdade.
      let fontes = modoTeste ? config.fontes : config.fontes.filter((f) => f !== 'exemplo');
      // Botão "Buscar ofertas agora" com lojas escolhidas: busca só nelas.
      if (Array.isArray(lojas) && lojas.length) {
        const escolhidas = fontes.filter((f) => lojas.includes(f));
        if (!escolhidas.length) return this.registrarLog('Nenhuma das lojas escolhidas está ativa. Marque pelo menos uma loja ligada.', 'erro');
        fontes = escolhidas;
        this.registrarLog(`Buscando só em: ${fontes.join(', ')}.`);
      }
      if (!fontes.length) {
        return this.registrarLog('Só a loja "Exemplo" está marcada, e ela só funciona no modo teste. Marque Shopee, AliExpress ou Mercado Livre.', 'erro');
      }

      this.registrarLog('Buscando promoções...');
      const rodadaAtual = this.contadorRodadas++;
      const listaDestinos = destinos();
      const termos = termosDaRodada(listaDestinos, rodadaAtual, (t) => this.registrarLog(t));
      this.registrarLog(`Buscando: ${termos.map((t) => t || 'destaques').join(', ')}.`);
      const ofertas = await buscarTodasAsOfertas(fontes, termos, (texto) => this.registrarLog(texto, 'erro'));
      // Guarda o menor preço de tudo o que viu e cria os selos automáticos.
      for (const oferta of ofertas) {
        if (!oferta?.id || !Number.isFinite(oferta.preco)) continue;
        const menorPrecoAnterior = this.historico.registrarPreco(oferta.id, oferta.preco);
        oferta.avisos = [...gerarSelos(oferta, { menorPrecoAnterior }), ...(oferta.avisos ?? [])];
      }
      this.fila.limparVencidos();
      this.programadas.limparVencidos();
      const escolhidas = filtrarOfertas(
        ofertas.filter((o) => !this.fila.tem(o.id) && !this.programadas.tem(o.id)),
        config,
        this.historico,
      ).filter((o) => modoTeste && !listaDestinos.length ? true : destinosDaOferta(o, listaDestinos).length > 0);
      this.registrarLog(`${ofertas.length} ofertas encontradas, ${escolhidas.length} passaram no filtro.`);

      // Ofertas que precisam do seu link de afiliado (Mercado Livre) vão para a fila do painel.
      for (const o of escolhidas) sortearChamada(o, opcoesMensagem().chamadas);
      const paraFila = escolhidas.filter((o) => o.precisaLinkAfiliado);
      const novasNaFila = paraFila.filter((o) => this.fila.adicionar(o, formatarMensagem(o, opcoesMensagem()))).length;
      if (novasNaFila) this.registrarLog(`🕓 ${novasNaFila} oferta(s) do Mercado Livre na fila esperando seu link de afiliado.`);
      const paraEnviar = escolhidas.filter((o) => !o.precisaLinkAfiliado);
      const programadas = paraEnviar.filter((o) =>
        this.programadas.adicionar(o, formatarMensagem(o, opcoesMensagem())),
      ).length;
      if (programadas) {
        this.registrarLog(`📤 ${programadas} oferta(s) na fila de envio (${this.programadas.tamanho} esperando).`);
      }
      this.historico.limpar(Math.max(config.naoRepetirHoras, 24) * 2);
    } finally {
      this.rodando = false;
      this.ultimaRodada = Date.now();
    }
  }

  /** Aprova uma oferta da fila do ML com o seu link de afiliado: ela vai para o começo da fila de envio. */
  aprovarDaFila(id, link) {
    const item = this.fila.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    const oferta = { ...item.oferta, link, precisaLinkAfiliado: false };
    const texto = formatarMensagem(oferta, opcoesMensagem());
    this.fila.remover(id);
    this.programadas.remover(oferta.id);
    this.programadas.adicionar(oferta, texto, { noComeco: true });
    this.registrarLog(`Aprovada, primeira da fila de envio: ${oferta.titulo}`);
    return { texto };
  }

  /** Oferta colada à mão no painel (Mercado Livre): vai para o começo da fila de envio. */
  adicionarManual(oferta) {
    sortearChamada(oferta, opcoesMensagem().chamadas);
    const menorPrecoAnterior = this.historico.registrarPreco(oferta.id, oferta.preco);
    oferta.avisos = gerarSelos(oferta, { menorPrecoAnterior });
    const texto = formatarMensagem(oferta, opcoesMensagem());
    this.fila.remover(oferta.id);
    this.programadas.remover(oferta.id);
    if (!this.programadas.adicionar(oferta, texto, { noComeco: true })) throw new Error('A fila de envio está cheia. Envie ou apague algumas ofertas antes.');
    this.registrarLog(`➕ Oferta do ML colada, primeira da fila de envio: ${oferta.titulo}`);
    return { texto };
  }

  /** Sorteia a espera até o próximo post, entre o mínimo e o máximo escolhidos (minutos). */
  sortearEspera() {
    const min = Math.max(0.5, Number(config.esperaMinMinutos) || 2);
    const max = Math.max(min, Number(config.esperaMaxMinutos) || 5);
    return Math.round((min + Math.random() * (max - min)) * 60 * 1000);
  }

  /** Chamado de tempos em tempos com o bot ligado: manda o primeiro da fila quando chega a hora. */
  async conferirFila() {
    if (!this.ligado || this.enviando || !this.programadas.tamanho) return;
    if (Date.now() < this.proximoEnvio) return;
    // Fora do horário de postar: a fila espera (o botão "Enviar agora" ainda funciona).
    if (!config.dryRun && !dentroDoHorario()) {
      if (!this.avisouHorario) this.registrarLog(`🌙 Fora do horário de postar (${textoHorario()}). A fila espera.`);
      this.avisouHorario = true;
      return;
    }
    this.avisouHorario = false;
    const enviou = await this.enviarItem(this.programadas.primeiro());
    if (enviou) this.proximoEnvio = Date.now() + this.sortearEspera();
  }

  /** Manda um item da fila agora (botão "Enviar agora"). */
  async enviarAgora(id) {
    const item = this.programadas.pegar(id);
    if (!item) throw new Error('Essa oferta não está mais na fila.');
    if (this.enviando) throw new Error('Já tem um post sendo enviado. Tente de novo em alguns segundos.');
    const enviou = await this.enviarItem(item, { lancarErro: true });
    if (enviou) this.proximoEnvio = Date.now() + this.sortearEspera();
  }

  /** Esvazia a fila de uma vez (só usado no teste seco, que não envia nada). */
  async enviarTudoEmModoTeste() {
    while (this.programadas.tamanho && config.dryRun) await this.enviarItem(this.programadas.primeiro());
  }

  /**
   * Publica um item da fila. Sem WhatsApp ou canal, o item continua na fila
   * esperando. Devolve true quando o item saiu da fila.
   */
  async enviarItem(item, { lancarErro = false } = {}) {
    this.enviando = true;
    try {
      const { oferta, texto } = item;
      if (config.dryRun) {
        if (config.rodarUmaVez) console.log(`\n----- [MODO TESTE, não enviado] -----\n${texto}\n`);
        this.salvarMensagem(oferta, texto, 'teste');
        this.programadas.remover(item.id);
        return true;
      }
      // Oferta de exemplo (falsa) nunca vai para o canal de verdade.
      if (String(oferta.id).startsWith('exemplo:')) {
        this.programadas.remover(item.id);
        return false;
      }
      const alvos = destinosDaOferta(oferta);
      const problema = problemaParaPostar(this.whatsapp, alvos.length ? alvos : destinos()) ?? (alvos.length ? null : 'a oferta não combina com os temas de nenhum destino');
      if (problema && alvos.length === 0 && destinos().length) {
        // Os temas mudaram e a oferta não serve mais para ninguém: sai da fila.
        this.programadas.remover(item.id);
        this.registrarLog(`Fora dos temas dos destinos, saiu da fila: ${oferta.titulo}`);
        if (lancarErro) throw new Error('Essa oferta não combina com os temas de nenhum destino.');
        return false;
      }
      if (problema) {
        if (lancarErro) throw new Error(`Não deu para enviar: ${problema}.`);
        this.registrarLog(`Fila de envio parada: ${problema}.`, 'erro');
        this.proximoEnvio = Date.now() + 60 * 1000;
        return false;
      }
      try {
        const { enviados, erros } = await publicar(this.whatsapp, texto, oferta.imagem, { lista: alvos });
        this.historico.registrar(oferta.id);
        this.salvarMensagem(oferta, texto, 'enviada', erros.length ? erros.map((e) => `${e.nome}: ${e.erro}`).join(' · ') : undefined, enviados);
        this.registrarLog(`Enviada${alvos.length > 1 ? ` (${enviados.join(', ')})` : ''}: ${oferta.titulo}`);
      } catch (erro) {
        this.salvarMensagem(oferta, texto, 'erro', erro.message);
        this.registrarLog(`Erro ao enviar "${oferta.titulo}": ${erro.message}`, 'erro');
        if (lancarErro) throw erro;
      } finally {
        this.programadas.remover(item.id);
      }
      return true;
    } finally {
      this.enviando = false;
    }
  }

  /** Tira da fila de envio (e não oferece de novo tão cedo). */
  excluirProgramada(id) {
    const item = this.programadas.pegar(id);
    if (!item) return;
    this.historico.registrar(id);
    this.programadas.remover(id);
    this.registrarLog(`Excluída da fila de envio: ${item.oferta.titulo}`);
  }

  /** Posta no canal uma oferta escolhida à mão na aba Produtos. */
  async postarNoCanal(oferta) {
    const texto = formatarMensagem(oferta, opcoesMensagem());
    if (config.dryRun) throw new Error('O PromoBotGT está em modo teste. Libere o envio no Início para postar no canal.');
    const problema = problemaParaPostar(this.whatsapp);
    if (problema) throw new Error(`Não deu para postar: ${problema}.`);
    // Postada à mão: vai para os destinos do tema dela; se não combinar com nenhum, vai para todos.
    const lista = destinosDaOferta(oferta);
    const { enviados, erros } = await publicar(this.whatsapp, texto, oferta.imagem, { lista: lista.length ? lista : destinos() });
    this.historico.registrar(oferta.id);
    this.salvarMensagem(oferta, texto, 'enviada', erros.length ? erros.map((e) => `${e.nome}: ${e.erro}`).join(' · ') : undefined, enviados);
    this.registrarLog(`Postada à mão (${enviados.join(', ')}): ${oferta.titulo}`);
    return { enviados, erros };
  }

  descartarDaFila(id) {
    const item = this.fila.pegar(id);
    if (!item) return;
    // Não oferece de novo tão cedo
    this.historico.registrar(id);
    this.fila.remover(id);
    this.registrarLog(`Descartada da fila: ${item.oferta.titulo}`);
  }

  /** Mensagem de teste para conferir se o canal está certo. */
  async enviarTeste() {
    const lista = destinos();
    if (!lista.length) throw new Error('Escolha um canal primeiro.');
    const texto = '✅ Teste do PromoBotGT: se você está vendo isto, o bot consegue publicar aqui.';
    const { enviados, erros } = await publicar(this.whatsapp, texto, null, { lista });
    this.salvarMensagem({ titulo: 'Mensagem de teste', loja: '-', link: '' }, texto, 'enviada', erros.length ? erros.map((e) => `${e.nome}: ${e.erro}`).join(' · ') : undefined, enviados);
    this.registrarLog(`Mensagem de teste enviada (${enviados.join(', ')}).`);
    return { enviados, erros };
  }

  salvarMensagem(oferta, texto, status, erro, destinos) {
    this.mensagens.unshift({
      quando: Date.now(),
      status, // enviada | teste | erro
      titulo: oferta.titulo,
      loja: oferta.loja,
      preco: oferta.preco,
      desconto: oferta.desconto,
      link: oferta.link,
      texto,
      erro,
      destinos,
    });
    this.mensagens.length = Math.min(this.mensagens.length, MAX_MENSAGENS);
    fs.mkdirSync(path.dirname(this.arquivoMensagens), { recursive: true });
    fs.writeFileSync(this.arquivoMensagens, JSON.stringify(this.mensagens, null, 2));
  }

  lerMensagens() {
    try {
      return JSON.parse(fs.readFileSync(this.arquivoMensagens, 'utf8'));
    } catch {
      return [];
    }
  }
}
