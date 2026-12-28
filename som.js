// SOM: vinheta de gol e apito do juiz. Tudo feito pelo navegador, sem arquivos de áudio.
const Som = {
  CHAVE: 'dono-da-prancheta-som',
  ligado: true,
  ctx: null,
  // Duração de cada apito, em segundos
  APITOS: { inicio:[.45], intervalo:[.25, .55], fim:[.25, .25, .9], penalti:[.2] },
  // Cada nota: [altura em Hz, quando começa, quanto dura]. Dó, mi, sol e o acorde cheio no fim
  MEU_GOL: [[523, 0, .2], [659, .11, .2], [784, .22, .25], [523, .4, .9], [659, .4, .9], [784, .4, .9], [1047, .4, .9]],
  GOL_SOFRIDO: [[392, 0, .25], [311, .16, .4]],

  alterna() {
    this.ligado = !this.ligado;
    try { localStorage.setItem(this.CHAVE, this.ligado ? '1' : '0'); } catch (e) {}
    if (this.ligado) return;
    if (this.ctx) { this.ctx.close(); this.ctx = null; } // corta o que estiver tocando
  },

  // O navegador só libera som depois de um clique, e "Jogar a rodada" é um
  prepara() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!this.ligado || !Audio) return false;
    if (!this.ctx) this.ctx = new Audio();
    this.ctx.resume();
    return true;
  },

  gol(meu) { if (this.prepara()) this.vinheta(this.ctx, this.ctx.currentTime + .02, meu ? this.MEU_GOL : this.GOL_SOFRIDO); },

  // Festa do título: uma subida de notas que termina num acorde longo
  CAMPEAO: [[392, 0, .18], [392, .16, .18], [392, .32, .18], [523, .48, .5], [466, .9, .2], [523, 1.1, .2], [587, 1.3, .3], [523, 1.65, 1.8], [659, 1.65, 1.8], [784, 1.65, 1.8], [1047, 1.65, 1.8]],
  festa() { if (this.prepara()) this.vinheta(this.ctx, this.ctx.currentTime + .05, this.CAMPEAO); },

  // Contagem do pênalti: um toque curto por segundo, mais agudo no fim
  tique(fim) { if (this.prepara()) this.vinheta(this.ctx, this.ctx.currentTime + .01, [[fim ? 880 : 587, 0, .09]]); },
  // Pancada na bola: tom grave e seco
  chute() { if (this.prepara()) this.vinheta(this.ctx, this.ctx.currentTime + .01, [[110, 0, .16], [165, 0, .08]]); },

  apito(momento) {
    if (!this.prepara()) return;
    let t = this.ctx.currentTime + .03;
    for (const dura of this.APITOS[momento]) { this.sopro(this.ctx, t, dura); t += dura + .13; }
  },

  // Toca as notas: cada uma começa forte e vai sumindo
  vinheta(ctx, t, notas) {
    for (const [nota, quando, dura] of notas) {
      const tom = ctx.createOscillator(), volume = ctx.createGain(), ini = t + quando;
      tom.type = 'triangle'; tom.frequency.value = nota;
      volume.gain.setValueAtTime(0, ini);
      volume.gain.linearRampToValueAtTime(.13, ini + .012);
      volume.gain.exponentialRampToValueAtTime(.001, ini + dura);
      tom.connect(volume); volume.connect(ctx.destination);
      tom.start(ini); tom.stop(ini + dura);
    }
  },

  // Um sopro: tom agudo que treme rápido, como a bolinha girando dentro do apito
  sopro(ctx, t, dura) {
    const tom = ctx.createOscillator(), bolinha = ctx.createOscillator(), tremor = ctx.createGain(), volume = ctx.createGain();
    tom.type = 'sine'; tom.frequency.value = 2900;
    bolinha.frequency.value = 38; tremor.gain.value = 170;
    bolinha.connect(tremor); tremor.connect(tom.frequency);
    volume.gain.setValueAtTime(0, t);
    volume.gain.linearRampToValueAtTime(.13, t + .02);
    volume.gain.setValueAtTime(.13, t + dura - .05);
    volume.gain.linearRampToValueAtTime(0, t + dura);
    tom.connect(volume); volume.connect(ctx.destination);
    for (const o of [tom, bolinha]) { o.start(t); o.stop(t + dura); }
  }
};
try { Som.ligado = localStorage.getItem(Som.CHAVE) !== '0'; } catch (e) {}
