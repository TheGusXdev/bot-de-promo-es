import { config } from './config.js';
import { buscarTodasAsOfertas } from './sources/index.js';
import { filtrarOfertas } from './filter.js';
import { formatarMensagem } from './format.js';
import { HistoricoEnvios } from './store.js';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function rodada({ enviar, historico }) {
  console.log(`\n[bot] ${new Date().toLocaleString('pt-BR')} buscando promoções...`);
  const ofertas = await buscarTodasAsOfertas(config.fontes);
  const escolhidas = filtrarOfertas(ofertas, config, historico);
  console.log(`[bot] ${escolhidas.length} de ${ofertas.length} ofertas passaram no filtro`);

  for (const [i, oferta] of escolhidas.entries()) {
    const texto = formatarMensagem(oferta);

    if (config.dryRun) {
      console.log(`\n----- [TESTE SECO, não enviado] -----\n${texto}\n`);
    } else {
      try {
        await enviar(texto, oferta.imagem);
        console.log(`[bot] enviada: ${oferta.titulo}`);
      } catch (erro) {
        console.error(`[bot] erro ao enviar "${oferta.titulo}":`, erro.message);
        continue;
      }
      historico.registrar(oferta.id);
      if (i < escolhidas.length - 1) await esperar(config.esperaEntreEnviosSegundos * 1000);
    }
  }

  historico.limpar(Math.max(config.naoRepetirHoras, 24) * 2);
}

async function main() {
  const historico = new HistoricoEnvios();
  let enviar = null;

  if (config.dryRun) {
    console.log('[bot] DRY_RUN ligado: nada será enviado ao WhatsApp.');
  } else {
    if (!config.canalJid.endsWith('@newsletter')) {
      throw new Error('Configure WHATSAPP_CHANNEL_JID no .env (termina em @newsletter). Veja o README.');
    }
    // Só carrega o WhatsApp quando for enviar de verdade.
    const { conectarWhatsApp, enviarParaCanal } = await import('./whatsapp.js');
    const sock = await conectarWhatsApp();
    enviar = (texto, imagem) => enviarParaCanal(sock, config.canalJid, texto, imagem);
  }

  await rodada({ enviar, historico });
  if (config.rodarUmaVez) process.exit(0);

  console.log(`[bot] próxima busca em ${config.intervaloMinutos} min.`);
  setInterval(() => {
    rodada({ enviar, historico }).catch((e) => console.error('[bot] erro na rodada:', e));
  }, config.intervaloMinutos * 60 * 1000);
}

main().catch((erro) => {
  console.error('[bot] erro fatal:', erro.message);
  process.exit(1);
});
