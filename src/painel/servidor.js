import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import gerarQr from 'qrcode-generator';
import { atualizarConfig, configPublica, config } from '../config.js';
import { formatarMensagem, sortearChamada, CAMPOS_MENSAGEM } from '../bot/mensagem.js';
import { modelos, opcoesMensagem } from '../bot/modelos.js';
import { estadoInicializacao, definirInicializacao } from '../sistema/inicializacao.js';
import { lerVersao } from '../sistema/versao.js';
import { exec } from 'node:child_process';
import { confPessoal, caminhosDoConf, destinosDoConf } from '../sistema/conf-pessoal.js';
import { buscarOfertas as ofertasDeExemplo } from '../lojas/exemplo.js';
import { LOJAS, testarLoja } from '../lojas/index.js';
import { validarLinkAfiliado, lerLinkDoML, ofertaColada } from '../lojas/mercadolivre.js';
import { linkAutorizacao, concluirConexao } from '../lojas/mercadolivre-conta.js';
import { gerarSelos } from '../bot/selos.js';
import { filtrarOfertas } from '../bot/filtro.js';
import { listaDeTemas, TEMAS, temasDaOferta } from '../bot/temas.js';
import { destinos as listarDestinos, destinosDaOferta, publicar } from '../bot/publicar.js';
import { testarTelegram } from '../bot/telegram.js';
import { salvarMarca, removerMarca, restaurarMarca, logoSalva, temSelo } from '../bot/marca.js';
import { dentroDoHorario, textoHorario } from '../bot/horario.js';
import { numeros, PRINCIPAL } from '../whatsapp/numeros.js';

// Campos que o painel não pode mudar pelo /api/config (têm rota própria, com conferência).
const SO_ROTA_PROPRIA = new Set(['destinos', 'canalFiltro', 'telegramToken', 'numeros']);
const LOJAS_VALIDAS = ['shopee', 'aliexpress', 'mercadolivre'];

/** Limpa o filtro de um destino (o que veio do navegador). */
function limparFiltro(f = {}) {
  const textos = (v, max) => (Array.isArray(v) ? v : String(v ?? '').split(','))
    .map((x) => String(x).replace(/[\r\n]/g, ' ').trim()).filter(Boolean).slice(0, max);
  return {
    temas: textos(f.temas, 30).filter((t) => TEMAS[t]),
    palavras: textos(f.palavras, 50).map((p) => p.slice(0, 60)),
    lojas: textos(f.lojas, 5).filter((l) => LOJAS_VALIDAS.includes(l)),
    descontoMinimo: Math.min(99, Math.max(0, Number(f.descontoMinimo) || 0)),
    marca: f.marca !== false,
  };
}

function limparDestino(d = {}) {
  const tipo = d.tipo === 'telegram' ? 'telegram' : 'whatsapp';
  let id = String(d.id ?? '').trim();
  if (tipo === 'telegram') {
    // Aceita @canal, -100123..., ou o link t.me/canal
    id = id.replace(/^(https?:\/\/)?t\.me\//i, '').replace(/\/+$/, '');
    if (/^[A-Za-z][\w]{3,}$/.test(id)) id = `@${id}`;
    if (!/^(@[A-Za-z][\w]{3,}|-?\d{5,})$/.test(id)) throw new Error(`Telegram: "${d.id}" não parece um @canal ou ID de grupo.`);
  } else if (!/^[\w.-]+@(newsletter|g\.us)$/.test(id)) throw new Error(`Destino do WhatsApp inválido: ${d.nome || id}`);
  return {
    tipo, id,
    ...(tipo === 'whatsapp' ? { numero: d.numero && numeros.existe(d.numero) ? d.numero : PRINCIPAL } : {}),
    nome: String(d.nome ?? '').replace(/[\r\n]/g, ' ').trim().slice(0, 80) || id,
    ativo: d.ativo !== false,
    ...limparFiltro(d),
  };
}

// Campos de chave de cada loja (nome no painel -> campo da configuração)
const CHAVES = {
  shopee: ['shopeeAppId', 'shopeeSecret'],
  aliexpress: ['aliAppKey', 'aliAppSecret', 'aliTrackingId'],
  mercadolivre: ['mlAccessToken', 'mlAppId', 'mlSecret', 'mlRedirectUri', 'mlModo', 'mlMattWord', 'mlMattTool'],
};

/** O que falta para liberar o envio de verdade. */
function checarLiberacao(whatsapp) {
  const lojasProntas = config.fontes.filter(
    (n) => !LOJAS[n]?.soTeste && LOJAS[n]?.configurada() && config.lojasTestadas.includes(n),
  );
  return {
    numero: whatsapp.estado === 'conectado',
    canal: listarDestinos().length > 0,
    loja: lojasProntas.length > 0,
    liberado: !config.dryRun,
  };
}

const PAGINA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html');
// Muda a cada vez que o programa inicia: o painel aberto no navegador usa isso
// para se recarregar sozinho depois de uma atualização/reinício.
const INSTANCIA = `${process.pid}-${Date.now()}`;

/**
 * Painel web local (só abre no seu computador: http://localhost:3000).
 * Serve a página e uma pequena API que o painel usa para controlar o bot.
 */
// Resultados da última busca da aba Produtos (para enviar sem confiar no que vem do navegador)
const ultimaBusca = new Map();

/** QR Code como imagem (data URL) com uns 280 px, para o painel mostrar. */
function qrComoImagem(texto) {
  const qr = gerarQr(0, 'M');
  qr.addData(texto);
  qr.make();
  const tamanho = Math.max(2, Math.floor(280 / (qr.getModuleCount() + 2)));
  return qr.createDataURL(tamanho, tamanho);
}

export function iniciarPainel({ bot, whatsapp, porta }) {
  restaurarMarca(); // baixou de novo? a logo volta da pasta de usuário
  const rotas = {
    'GET /api/estado': async () => {
      const destinosAtuais = listarDestinos();
      return {
      // Destinos ligados agora (para a fila inteligente e o Início).
      destinosAtivos: destinosAtuais.map((d) => ({ id: d.id, nome: d.nome, tipo: d.tipo, grupo: d.id.endsWith('@g.us'), principal: Boolean(d.principal) })),
      whatsapp: {
        estado: whatsapp.estado,
        numero: whatsapp.numero,
        erro: whatsapp.erro,
        codigoPareamento: whatsapp.codigoPareamento,
        qrImagem: whatsapp.qr ? qrComoImagem(whatsapp.qr) : null,
      },
      bot: {
        ligado: bot.ligado,
        estado: bot.estado,
        rodando: bot.rodando,
        ultimaRodada: bot.ultimaRodada,
        proximaRodada: bot.proximaRodada,
      },
      config: configPublica(),
      lojas: Object.fromEntries(
        Object.entries(LOJAS).map(([nome, loja]) => [
          nome,
          {
            titulo: loja.titulo,
            soTeste: Boolean(loja.soTeste),
            configurada: loja.configurada(),
            usar: config.fontes.includes(nome),
            testada: config.lojasTestadas.includes(nome),
          },
        ]),
      ),
      liberacao: checarLiberacao(whatsapp),
      temas: listaDeTemas(),
      numeros: numeros.lista(qrComoImagem),
      horario: { dentro: dentroDoHorario(), texto: textoHorario() },
      marca: { selo: temSelo() },
      servidor: { instancia: INSTANCIA, pasta: process.cwd() }, // pasta: o modo portátil usa para trazer a instalação antiga
      conf: {
        arquivos: caminhosDoConf().filter((a) => fs.existsSync(a)),
        destino: destinosDoConf()[0],
        aplicados: confPessoal.aplicados,
        erro: confPessoal.erro ?? confPessoal.erroAoSalvar ?? null,
      },
      fila: bot.fila.itens.map((i) => ({
        id: i.oferta.id,
        criadoEm: i.criadoEm,
        titulo: i.oferta.titulo,
        loja: i.oferta.loja,
        preco: i.oferta.preco,
        precoOriginal: i.oferta.precoOriginal,
        desconto: i.oferta.desconto,
        imagem: i.oferta.imagem,
        produto: i.oferta.produto || i.oferta.link,
        selos: i.oferta.avisos ?? [],
        texto: i.texto,
      })),
      programadas: bot.programadas.itens.map((i) => ({
        id: i.id,
        // Fila inteligente: para onde esta oferta vai e de que tipo ela é.
        destinos: destinosDaOferta(i.oferta, destinosAtuais).map((d) => d.id),
        temas: temasDaOferta(i.oferta).map((t) => TEMAS[t]?.nome ?? t),
        criadoEm: i.criadoEm,
        titulo: i.oferta.titulo,
        loja: i.oferta.loja,
        preco: i.oferta.preco,
        precoOriginal: i.oferta.precoOriginal,
        desconto: i.oferta.desconto,
        imagem: i.oferta.imagem,
        link: i.oferta.link,
        texto: i.texto,
        editado: Boolean(i.editado),
      })),
      envio: {
        proximo: bot.ligado && bot.programadas.tamanho ? Math.max(bot.proximoEnvio, Date.now()) : null,
        enviando: bot.enviando,
        min: config.esperaMinMinutos,
        max: config.esperaMaxMinutos,
      },
      modelos: { ativo: modelos.ativo, lista: modelos.lista, campos: CAMPOS_MENSAGEM },
      automacao: { inicializacao: estadoInicializacao(), versao: lerVersao() },
      totais: {
        enviadas: bot.mensagens.filter((m) => m.status === 'enviada').length,
        erros: bot.mensagens.filter((m) => m.status === 'erro').length,
      },
      mensagens: bot.mensagens.slice(0, 50),
      log: bot.log.slice(0, 50),
      };
    },

    'POST /api/whatsapp/conectar': async () => {
      whatsapp.erro = null;
      await whatsapp.iniciar();
    },
    'POST /api/whatsapp/codigo': async ({ numero }) => ({ codigo: await whatsapp.pedirCodigo(numero) }),
    'POST /api/encerrar': async ({ desconectar }) => {
      const { encerrar } = await import('../sistema/encerrar.js');
      setTimeout(() => encerrar({ desconectar: Boolean(desconectar), motivo: 'botão no painel' }), 300);
    },
    'POST /api/whatsapp/sair': async () => {
      if (bot.ligado) bot.pausar();
      atualizarConfig({ botEstado: bot.estado });
      await whatsapp.sair();
    },

    'POST /api/canal': async ({ link }) => {
      const canal = await whatsapp.descobrirCanal(link);
      atualizarConfig({ canalJid: canal.id, canalNome: canal.nome });
      bot.registrarLog(`Canal escolhido: ${canal.nome}`);
      return canal;
    },
    'POST /api/canal/teste': async () => bot.enviarTeste(),

    'POST /api/bot/ligar': async () => {
      bot.ligar();
      atualizarConfig({ botEstado: 'ligado' });
    },
    'POST /api/bot/pausar': async () => {
      bot.pausar();
      atualizarConfig({ botEstado: bot.estado });
    },
    'POST /api/bot/desligar': async () => {
      bot.desligar();
      atualizarConfig({ botEstado: 'desligado' });
    },
    'POST /api/bot/rodar': async ({ lojas } = {}) => {
      const lista = Array.isArray(lojas) ? lojas.map(String).filter((l) => l in LOJAS) : [];
      bot.rodada({ lojas: lista }).catch((e) => bot.registrarLog(`Erro na rodada: ${e.message}`, 'erro'));
    },

    // Mostra como ficam as mensagens com as ofertas de exemplo (não envia nada).
    'POST /api/previa': async ({ chamadas, linhas }) => {
      const lista = Array.isArray(chamadas) && chamadas.length ? chamadas.map(String) : config.chamadas;
      const modelo = Array.isArray(linhas) ? linhas.map(String) : modelos.linhasAtivas;
      const ofertas = await ofertasDeExemplo();
      return {
        textos: ofertas.map((o) => formatarMensagem(o, { chamadas: lista, linhas: modelo })),
      };
    },

    // ---------- Modelos de mensagem ----------
    'POST /api/modelos/salvar': async ({ id, nome, linhas }) => {
      const novoId = modelos.salvar({ id, nome, linhas });
      bot.registrarLog(`Modelo de mensagem salvo: ${modelos.pegar(novoId).nome}`);
      return { id: novoId };
    },
    'POST /api/modelos/usar': async ({ id }) => {
      modelos.usar(id);
      bot.registrarLog(`Modelo de mensagem em uso: ${modelos.pegar(id).nome}`);
    },
    'POST /api/modelos/renomear': async ({ id, nome }) => modelos.renomear(id, nome),
    'POST /api/modelos/excluir': async ({ id }) => modelos.excluir(id),

    'POST /api/inicializacao': async ({ ligar }) => definirInicializacao(Boolean(ligar)),

    // ---------- Lojas e afiliados ----------
    'POST /api/lojas/salvar': async ({ loja, usar, ...campos }) => {
      if (!LOJAS[loja]) throw new Error('Loja desconhecida.');
      const novos = {};
      for (const campo of CHAVES[loja] ?? []) {
        // Campos secretos vazios = manter o que já estava salvo
        if (campos[campo] !== undefined && campos[campo] !== '') novos[campo] = campos[campo];
      }
      if (Object.keys(novos).length) {
        // Chave nova: precisa testar de novo
        novos.lojasTestadas = config.lojasTestadas.filter((n) => n !== loja);
      }
      if (usar !== undefined) {
        const fontes = new Set(config.fontes);
        if (usar) fontes.add(loja);
        else fontes.delete(loja);
        novos.fontes = [...fontes];
      }
      atualizarConfig(novos);
      bot.registrarLog(`${LOJAS[loja].titulo}: configurações salvas.`);
    },

    'POST /api/lojas/testar': async ({ loja, palavra, ligar }) => {
      if (!LOJAS[loja]) throw new Error('Loja desconhecida.');
      // Sem palavra: no modo "de tudo" testa os destaques da loja.
      const termo = String(palavra ?? '').trim() || (config.buscaModo === 'palavras' ? config.palavrasChave[0] || 'celular' : '');
      const inicio = Date.now();
      const ofertas = await testarLoja(loja, termo);
      for (const o of ofertas) o.avisos = [...gerarSelos(o), ...(o.avisos ?? [])];
      const passam = new Set(
        filtrarOfertas(ofertas, { ...config, maxPorRodada: Infinity }, bot.historico).map((o) => o.id),
      );
      // Funcionou: marca a loja como testada e já liga ela nas buscas.
      if (ofertas.length && !LOJAS[loja].soTeste) {
        atualizarConfig({
          lojasTestadas: [...new Set([...config.lojasTestadas, loja])],
          // ligar: false = só confere, sem ligar a loja nas buscas
          ...(ligar === false ? {} : { fontes: [...new Set([...config.fontes, loja])] }),
        });
      }
      bot.registrarLog(`Teste ${LOJAS[loja].titulo} ("${termo || 'destaques'}"): ${ofertas.length} produtos, ${passam.size} passam no filtro.`);
      return {
        termo,
        segundos: ((Date.now() - inicio) / 1000).toFixed(1),
        total: ofertas.length,
        passam: passam.size,
        aviso: ofertas.aviso,
        ofertas: ofertas
          .sort((a, b) => (passam.has(b.id) - passam.has(a.id)) || b.desconto - a.desconto)
          .slice(0, 12)
          .map((o) => ({
            titulo: o.titulo,
            loja: o.loja,
            preco: o.preco,
            precoOriginal: o.precoOriginal,
            desconto: o.desconto,
            imagem: o.imagem,
            link: o.link,
            precisaLinkAfiliado: Boolean(o.precisaLinkAfiliado),
            selos: o.avisos,
            passa: passam.has(o.id),
            texto: formatarMensagem(o, opcoesMensagem()),
          })),
      };
    },

    // ---------- Conectar a conta do Mercado Livre ----------
    'POST /api/ml/autorizar': async () => ({ url: linkAutorizacao() }),
    'POST /api/ml/conectar': async ({ endereco }) => {
      const r = await concluirConexao(endereco);
      atualizarConfig({ lojasTestadas: config.lojasTestadas.filter((n) => n !== 'mercadolivre') });
      bot.registrarLog(`Conta do Mercado Livre conectada${r.renovaSozinho ? ' (o token renova sozinho)' : ''}.`);
      return r;
    },

    // ---------- Fila do Mercado Livre ----------
    // ---------- Produtos: busca personalizada ----------
    'POST /api/produtos/buscar': async ({ termo, lojas: escolhidas }) => {
      const busca = String(termo ?? '').trim();
      if (!busca) throw new Error('Digite o que você quer procurar.');
      const reais = Object.values(LOJAS).filter((l) => !l.soTeste && l.configurada()
        && (!Array.isArray(escolhidas) || escolhidas.includes(l.nome)));
      const lojas = reais.length ? reais : [LOJAS.exemplo];
      const inicio = Date.now();
      const resultados = await Promise.allSettled(lojas.map((l) => testarLoja(l.nome, busca)));
      const erros = [];
      ultimaBusca.clear();
      const ofertas = [];
      resultados.forEach((r, i) => {
        if (r.status === 'rejected') return erros.push({ loja: lojas[i].titulo, erro: r.reason.message });
        for (const o of r.value) {
          if (!o?.id || !Number.isFinite(o.preco)) continue;
          const menorPrecoAnterior = bot.historico.registrarPreco(o.id, o.preco);
          o.avisos = [...gerarSelos(o, { menorPrecoAnterior }), ...(o.avisos ?? [])];
          o.lojaNome = lojas[i].nome;
          sortearChamada(o, opcoesMensagem().chamadas);
          ultimaBusca.set(o.id, o);
          ofertas.push(o);
        }
      });
      bot.historico.salvarPrecos();
      bot.registrarLog(`Busca de produtos "${busca}": ${ofertas.length} resultados.`);
      return {
        termo: busca,
        exemplo: !reais.length,
        segundos: ((Date.now() - inicio) / 1000).toFixed(1),
        erros,
        ofertas: ofertas.map((o) => ({
          id: o.id,
          lojaNome: o.lojaNome,
          lojaTitulo: LOJAS[o.lojaNome].titulo,
          loja: o.loja,
          titulo: o.titulo,
          preco: o.preco,
          precoOriginal: o.precoOriginal,
          desconto: o.desconto || 0,
          vendidos: o.vendidos || 0,
          imagem: o.imagem,
          link: o.link,
          produto: o.produto || o.link,
          precisaLinkAfiliado: Boolean(o.precisaLinkAfiliado),
          selos: o.avisos,
          texto: formatarMensagem(o, opcoesMensagem()),
        })),
      };
    },
    // destino: 'texto' (só monta a mensagem), 'pessoa' (manda pelo bot para um número) ou 'canal'
    'POST /api/produtos/enviar': async ({ id, destino, numero, link }) => {
      const original = ultimaBusca.get(id);
      if (!original) throw new Error('Essa oferta não está mais na lista. Faça a busca de novo.');
      let oferta = original;
      if (original.precisaLinkAfiliado && String(link ?? '').trim()) {
        oferta = { ...original, link: validarLinkAfiliado(link), precisaLinkAfiliado: false };
      }
      const texto = formatarMensagem(oferta, opcoesMensagem());
      if (destino === 'texto') return { texto, link: oferta.link };
      if (LOJAS[original.lojaNome]?.soTeste) throw new Error('Esta é uma oferta de exemplo (falsa): não dá para enviar.');
      if (oferta.precisaLinkAfiliado) throw new Error('Cole seu link de afiliado do Mercado Livre antes de enviar.');
      if (destino === 'pessoa') {
        await whatsapp.enviarParaPessoa(numero, texto, oferta.imagem);
        bot.registrarLog(`Oferta enviada para ${String(numero).replace(/\D/g, '')}: ${oferta.titulo}`);
        return { texto };
      }
      if (destino === 'canal') {
        await bot.postarNoCanal(oferta);
        return { texto };
      }
      throw new Error('Destino desconhecido.');
    },

    'POST /api/fila/aprovar': async ({ id, link }) => bot.aprovarDaFila(id, validarLinkAfiliado(link)),
    // ---------- Fila de envio ----------
    'POST /api/programadas/editar': async ({ id, texto }) => bot.programadas.editarTexto(id, texto),
    'POST /api/programadas/trocar-chamada': async ({ id }) => {
      const texto = bot.programadas.trocarChamada(String(id), (oferta) => {
        sortearChamada(oferta, opcoesMensagem().chamadas);
        return formatarMensagem(oferta, opcoesMensagem());
      });
      return { texto };
    },
    'POST /api/produtos/trocar-chamada': async ({ id }) => {
      const oferta = ultimaBusca.get(id);
      if (!oferta) throw new Error('Essa oferta não está mais na lista. Faça a busca de novo.');
      sortearChamada(oferta, opcoesMensagem().chamadas);
      return { texto: formatarMensagem(oferta, opcoesMensagem()) };
    },
    'POST /api/programadas/excluir': async ({ id }) => bot.excluirProgramada(id),
    'POST /api/programadas/ordem': async ({ ids }) => bot.programadas.reordenar(ids),
    'POST /api/programadas/enviar-agora': async ({ id }) => bot.enviarAgora(id),

    'POST /api/fila/descartar': async ({ id }) => bot.descartarDaFila(id),

    // ---------- Oferta do ML colada à mão ----------
    'POST /api/ml/ler-link': async ({ link }) => lerLinkDoML(link),
    'POST /api/ml/adicionar': async (dados) => bot.adicionarManual(ofertaColada(dados ?? {})),

    // ---------- Liberar envio de verdade ----------
    'POST /api/liberar': async () => {
      const c = checarLiberacao(whatsapp);
      if (!c.numero) throw new Error('Conecte o número do WhatsApp primeiro.');
      if (!c.canal) throw new Error('Escolha o canal primeiro.');
      if (!c.loja) throw new Error('Teste pelo menos uma loja (Shopee, AliExpress ou Mercado Livre) na aba "Lojas e afiliados".');
      atualizarConfig({ dryRun: false });
      // Ofertas de exemplo que estavam na fila de envio saem antes de começar a postar de verdade.
      for (const item of [...bot.programadas.itens]) if (item.id.startsWith('exemplo:')) bot.programadas.remover(item.id);
      bot.registrarLog('🚀 Modo produção: o bot publica no canal de verdade.');
    },
    'POST /api/modo-teste': async () => {
      atualizarConfig({ dryRun: true });
      bot.registrarLog('🧪 Modo teste: nada será enviado ao WhatsApp.');
    },

    // ---------- Arquivo pessoal (promobotgt.conf) ----------
    'POST /api/conf/mostrar': async () => {
      const alvo = caminhosDoConf().filter((a) => fs.existsSync(a)).pop();
      if (!alvo) throw new Error('O promobotgt.conf é criado na primeira vez que você salvar algo no painel.');
      const comando = process.platform === 'win32' ? `explorer /select,"${alvo}"`
        : process.platform === 'darwin' ? `open -R "${alvo}"` : `xdg-open "${path.dirname(alvo)}"`;
      exec(comando, { windowsHide: true }, () => {});
    },

    // ---------- Onde postar: destinos, temas e Telegram ----------
    'POST /api/destinos/salvar': async ({ canalFiltro, destinos, canalNome }) => {
      const novos = {};
      if (canalNome !== undefined && config.canalJid) {
        const nome = String(canalNome).replace(/[\r\n]/g, ' ').trim().slice(0, 80);
        if (nome) novos.canalNome = nome;
      }
      if (canalFiltro !== undefined) novos.canalFiltro = limparFiltro(canalFiltro);
      if (destinos !== undefined) {
        if (!Array.isArray(destinos) || destinos.length > 50) throw new Error('Lista de destinos inválida.');
        const lista = destinos.map(limparDestino);
        const vistos = new Set();
        novos.destinos = lista.filter((d) => !vistos.has(d.id) && vistos.add(d.id) && d.id !== config.canalJid);
      }
      atualizarConfig(novos);
      bot.registrarLog('Destinos salvos.');
    },
    'POST /api/whatsapp/grupos': async ({ numero }) => {
      const c = numeros.conexao(numero);
      if (!c) throw new Error('Número não encontrado.');
      return { grupos: await c.listarGrupos() };
    },
    'POST /api/destinos/canal': async ({ link, numero }) => {
      const c = numeros.conexao(numero);
      if (!c) throw new Error('Número não encontrado.');
      return c.descobrirCanal(link);
    },

    // ---------- Números extras do WhatsApp ----------
    'POST /api/numeros/adicionar': async ({ nome }) => {
      const id = numeros.adicionar(nome);
      await numeros.conexao(id).iniciar(); // já mostra o QR Code
      bot.registrarLog(`Número extra adicionado: ${numeros.nome(id)}. Leia o QR Code com o celular dele.`);
      return { id };
    },
    'POST /api/numeros/conectar': async ({ id }) => {
      const c = numeros.extras.get(id)?.conexao;
      if (!c) throw new Error('Número não encontrado.');
      c.erro = null;
      await c.iniciar();
    },
    'POST /api/numeros/codigo': async ({ id, numero }) => {
      const c = numeros.extras.get(id)?.conexao;
      if (!c) throw new Error('Número não encontrado.');
      return { codigo: await c.pedirCodigo(numero) };
    },
    'POST /api/numeros/renomear': async ({ id, nome }) => numeros.renomear(id, nome),
    'POST /api/numeros/sair': async ({ id }) => {
      const c = numeros.extras.get(id)?.conexao;
      if (!c) throw new Error('Número não encontrado.');
      await c.sair();
      bot.registrarLog(`${numeros.nome(id)} desconectado.`);
    },
    'POST /api/numeros/remover': async ({ id }) => {
      const nome = numeros.nome(id);
      await numeros.remover(id);
      // Destinos que usavam esse número passam para o número principal.
      const lista = (config.destinos ?? []).map((d) => (d.numero === id ? { ...d, numero: PRINCIPAL } : d));
      atualizarConfig({ destinos: lista });
      bot.registrarLog(`Número removido: ${nome}. Os destinos dele voltaram para o número principal.`);
    },
    'POST /api/destinos/testar': async ({ id }) => {
      const alvo = listarDestinos().find((d) => d.id === id);
      if (!alvo) throw new Error('Salve o destino antes de testar.');
      const texto = '✅ Teste do PromoBotGT: se você está vendo isto, o bot consegue publicar aqui.';
      await publicar(whatsapp, texto, null, { lista: [alvo] });
      bot.registrarLog(`Mensagem de teste enviada para ${alvo.nome}.`);
    },
    'POST /api/telegram/ativo': async ({ ligar }) => {
      atualizarConfig({ telegramAtivo: Boolean(ligar) });
      bot.registrarLog(ligar ? 'Telegram ligado.' : 'Telegram desligado: não posta mais lá.');
    },
    'POST /api/telegram/salvar': async ({ token }) => {
      const t = String(token ?? '').trim();
      if (t && !/^\d{5,}:[\w-]{20,}$/.test(t)) throw new Error('Esse token não parece certo. Ele tem o formato 123456789:ABC... (copie do @BotFather).');
      if (t) await testarTelegram(t, []); // confere com o Telegram antes de salvar
      atualizarConfig({ telegramToken: t });
      bot.registrarLog(t ? 'Telegram: token do bot salvo.' : 'Telegram: token removido.');
    },
    'POST /api/telegram/testar': async ({ chat }) => {
      if (!config.telegramToken) throw new Error('Salve o token do bot do Telegram primeiro.');
      const id = limparDestino({ tipo: 'telegram', id: chat }).id;
      const r = await testarTelegram(config.telegramToken, [id]);
      if (!r.resultados[0].ok) throw new Error(r.resultados[0].erro);
      return { bot: r.bot, id };
    },

    // ---------- Marca na foto ----------
    'POST /api/marca/logo': async () => ({ logo: logoSalva() }),
    'POST /api/marca/salvar': async ({ logo, selo, ...campos }) => {
      if (logo !== undefined || selo !== undefined) salvarMarca({ logo, selo });
      const permitidos = ['marcaAtiva', 'marcaTexto', 'marcaPosicao', 'marcaTamanho'];
      const novos = Object.fromEntries(Object.entries(campos).filter(([c]) => permitidos.includes(c)));
      if (Object.keys(novos).length) atualizarConfig(novos);
      bot.registrarLog('Marca na foto salva.');
    },
    'POST /api/marca/remover': async () => {
      removerMarca();
      atualizarConfig({ marcaAtiva: false });
      bot.registrarLog('Logo da marca removida.');
    },

    'POST /api/config': async (campos) => {
      for (const c of Object.keys(campos)) if (SO_ROTA_PROPRIA.has(c)) delete campos[c];
      const intervaloAntes = config.intervaloMinutos;
      atualizarConfig(campos);
      if (config.esperaMinMinutos > config.esperaMaxMinutos) {
        atualizarConfig({ esperaMinMinutos: config.esperaMaxMinutos, esperaMaxMinutos: config.esperaMinMinutos });
      }
      bot.registrarLog('Configurações salvas.');
      if (bot.ligado && config.intervaloMinutos !== intervaloAntes) {
        bot.agendar(config.intervaloMinutos * 60 * 1000);
      }
    },
  };

  const servidor = http.createServer(async (req, res) => {
    // Só aceita acesso pelo próprio computador.
    const host = (req.headers.host || '').split(':')[0];
    if (!['localhost', '127.0.0.1'].includes(host)) {
      res.writeHead(403).end('Acesso permitido só pelo próprio computador.');
      return;
    }

    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(PAGINA).pipe(res);
      return;
    }

    const rota = rotas[`${req.method} ${url.pathname}`];
    if (!rota) {
      res.writeHead(404).end('Não encontrado');
      return;
    }
    if (req.method === 'POST' && !String(req.headers['content-type']).includes('application/json')) {
      res.writeHead(415).end('Use JSON');
      return;
    }

    try {
      let corpo = {};
      if (req.method === 'POST') {
        let dados = '';
        for await (const parte of req) {
          dados += parte;
          if (dados.length > 15 * 1024 * 1024) throw new Error('Arquivo grande demais.');
        }
        corpo = dados ? JSON.parse(dados) : {};
      }
      const resultado = (await rota(corpo)) ?? { ok: true };
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(resultado));
    } catch (erro) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ erro: erro.message }));
    }
  });

  return new Promise((resolve, reject) => {
    servidor.once('error', (erro) => {
      if (erro.code === 'EADDRINUSE') {
        reject(Object.assign(new Error(`A porta ${porta} está sendo usada por outro programa. Mude PAINEL_PORTA no .env (ex.: PAINEL_PORTA=3001).`), { code: 'EADDRINUSE' }));
      } else reject(erro);
    });
    servidor.listen(porta, '127.0.0.1', () => resolve(servidor));
  });
}
