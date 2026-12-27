/**
 * Calcula o Destino Final do Universo (Era VIII) como consequência direta
 * dos parâmetros calibrados e decisões do jogador ao longo das 8 Eras:
 *
 * - planckEnergy (Era I): densidade/constante cosmológica na ignição (68%–92%)
 * - avgStability (Eras I–VII): nível de ordem vs. entropia mantido nas eras
 * - meteorEnergyMMT (Era VII): energia do impacto de Chicxulub (15–250M MT)
 * - collapsedUniverses: quantas falhas/colapsos ocorreram antes de estabilizar
 */
export function computeCosmicEnding(profile) {
  const planck = typeof profile.planckEnergy === 'number' ? profile.planckEnergy : 80;
  const stabilities = Object.values(profile.eraStabilities || {});
  const avgStability = stabilities.length
    ? stabilities.reduce((a, b) => a + b, 0) / stabilities.length
    : 72;
  const meteor = typeof profile.meteorEnergyMMT === 'number' ? profile.meteorEnergyMMT : 90;
  const collapses = profile.collapsedUniverses || 0;

  const metricsSummary = [
    `Ignição de Planck (Era I): ${Math.round(planck)}%`,
    `Estabilidade Média das Eras: ${Math.round(avgStability)}%`,
    `Impacto de Chicxulub (Era VII): ${meteor.toFixed(1)}M MT`,
    `Universos Colapsados: ${collapses}`
  ];

  // 1. BIG RIP — Alta entropia / baixa estabilidade média ou muitos colapsos
  if (avgStability < 58 || collapses >= 4) {
    return {
      id: 'big-rip',
      kicker: 'FINAL I DE IV • CONSEQUÊNCIA DE ALTA ENTROPIA',
      title: 'BIG RIP — O Grande Rasgo',
      colorHex: '#fb7185',
      summary:
        'A instabilidade acumulada ao longo das eras amplificou a energia escura fantasma (w < −1). Em um futuro distante, a expansão acelerada rompe galáxias, desfaz sistemas solares e, nos instantes finais, rasga o próprio tecido do espaço-tempo — mas os 6 Fótons de Memória que você salvou ecoam além do rasgo.',
      metricsSummary
    };
  }

  // 2. EQUILÍBRIO HARMONIOSO (Final Supremo / Sintonia Fina)
  if (planck >= 76 && planck <= 84 && avgStability >= 70 && meteor >= 30 && meteor <= 180) {
    return {
      id: 'harmonic',
      kicker: 'FINAL IV DE IV • SINTONIA FINA SUPREMA (FINAL SECRETO)',
      title: 'EQUILÍBRIO HARMONIOSO — O Cosmos que se Conhece',
      colorHex: '#fef08a',
      summary:
        'Sua precisão cirúrgica no Big Bang, a alta estabilidade preservada em cada era e a calibração exata do impacto de Chicxulub criaram um universo em sintonia fina extraordinária. A consciência transcendeu a escala planetária, preservou integralmente a Crônica do Cosmos e plantou uma nova semente luminosa no vácuo quântico.',
      metricsSummary
    };
  }

  // 3. BIG CRUNCH -> BIG BOUNCE (Universo Cíclico / Densidade mais alta na Era I)
  if (planck < 76) {
    return {
      id: 'big-bounce',
      kicker: 'FINAL II DE IV • CONSEQUÊNCIA DE DENSIDADE GRAVITACIONAL ALTA',
      title: 'BIG BOUNCE — O Eterno Renascimento Cíclico',
      colorHex: '#f5b942',
      summary:
        'Como você detonou o Big Bang na faixa mais densa da Zona Crítica (68%–75%), a gravidade da matéria eventualmente venceu a energia escura. Após trilhões de anos, a expansão desacelerou e reverteu em um Big Crunch dourado — gerando um novo Big Bang e recomeçando a sinfonia cósmica.',
      metricsSummary
    };
  }

  // 4. BIG FREEZE (Expansão Eterna / Morte Térmica — faixa 85%–92% ou padrão)
  return {
    id: 'big-freeze',
    kicker: 'FINAL III DE IV • CONSEQUÊNCIA DE EXPANSÃO ACELERADA',
    title: 'BIG FREEZE — A Expansão Eterna e o Silêncio',
    colorHex: '#38bdf8',
    summary:
      'A energia de Planck elevada na ignição (acima de 84%) impulsionou uma constante cosmológica dominante. O universo expande para sempre: em 10¹⁴ anos a última estrela se apaga, em 10⁶⁷ anos os buracos negros evaporam por radiação Hawking, mas a memória preservada por você permanece inscrita no horizonte cósmico.',
    metricsSummary
  };
}
