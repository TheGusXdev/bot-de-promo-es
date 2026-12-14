// Roda uma rodada só, sem enviar nada (funciona igual no Windows, Mac e Linux).
process.env.DRY_RUN = 'true';
process.env.RUN_ONCE = 'true';
await import('../src/index.js');
