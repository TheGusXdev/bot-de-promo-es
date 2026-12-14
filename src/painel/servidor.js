import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { atualizarConfig, configPublica, config } from '../config.js';
import { formatarMensagem } from '../format.js';
import { estadoInicializacao, definirInicializacao } from '../inicializacao.js';
import { lerVersao } from '../versao.js';
import { buscarOfertas as ofertasDeExemplo } from '../sources/exemplo.js';

const PAGINA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html');

/**
 * Painel web local (só abre no seu computador: http://localhost:3000).
 * Serve a página e uma pequena API que o painel usa para controlar o bot.
 */
export function iniciarPainel({ bot, whatsapp, porta }) {
  const rotas = {
    'GET /api/estado': async () => ({
      whatsapp: {
        estado: whatsapp.estado,
        numero: whatsapp.numero,
        erro: whatsapp.erro,
        codigoPareamento: whatsapp.codigoPareamento,
        qrImagem: whatsapp.qr ? await QRCode.toDataURL(whatsapp.qr, { margin: 1, width: 280 }) : null,
      },
      bot: {
        ligado: bot.ligado,
        rodando: bot.rodando,
        ultimaRodada: bot.ultimaRodada,
        proximaRodada: bot.proximaRodada,
      },
      config: configPublica(),
      automacao: { inicializacao: estadoInicializacao(), versao: lerVersao() },
      totais: {
        enviadas: bot.mensagens.filter((m) => m.status === 'enviada').length,
        erros: bot.mensagens.filter((m) => m.status === 'erro').length,
      },
      mensagens: bot.mensagens.slice(0, 50),
      log: bot.log.slice(0, 50),
    }),

    'POST /api/whatsapp/conectar': async () => {
      whatsapp.erro = null;
      await whatsapp.iniciar();
    },
    'POST /api/whatsapp/codigo': async ({ numero }) => ({ codigo: await whatsapp.pedirCodigo(numero) }),
    'POST /api/whatsapp/sair': async () => {
      bot.pausar();
      atualizarConfig({ botLigado: false });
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
      atualizarConfig({ botLigado: true });
      bot.ligar();
    },
    'POST /api/bot/pausar': async () => {
      atualizarConfig({ botLigado: false });
      bot.pausar();
    },
    'POST /api/bot/rodar': async () => {
      bot.rodada().catch((e) => bot.registrarLog(`Erro na rodada: ${e.message}`, 'erro'));
    },

    // Mostra como ficam as mensagens com as ofertas de exemplo (não envia nada).
    'POST /api/previa': async ({ chamadas, rodape }) => {
      const lista = Array.isArray(chamadas) && chamadas.length ? chamadas.map(String) : config.chamadas;
      const ofertas = await ofertasDeExemplo();
      return {
        textos: ofertas.map((o) => formatarMensagem(o, { chamadas: lista, rodape: rodape ?? config.rodape })),
      };
    },

    'POST /api/inicializacao': async ({ ligar }) => definirInicializacao(Boolean(ligar)),

    'POST /api/config': async (campos) => {
      const intervaloAntes = config.intervaloMinutos;
      atualizarConfig(campos);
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
        for await (const parte of req) dados += parte;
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
        reject(new Error(`A porta ${porta} já está em uso. O bot já está aberto em outra janela? Ou mude PAINEL_PORTA no .env.`));
      } else reject(erro);
    });
    servidor.listen(porta, '127.0.0.1', () => resolve(servidor));
  });
}
