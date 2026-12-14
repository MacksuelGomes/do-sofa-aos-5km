// Do Sofá aos 5km — dados do plano (8 semanas, 24 treinos)
// Blocos do treino guiado: [tipo, minutos] — tipos: aquecimento, trote, caminhada, mobilidade
function rep(n, blocos) { var out = []; for (var i = 0; i < n; i++) out = out.concat(blocos); return out; }
function treino(nome, min, descricao, blocos) { return { nome: nome, min: min, descricao: descricao, blocos: blocos }; }
var A5 = [["aquecimento", 5]], F5 = [["caminhada", 5]];
function tc(t, c) { return [["trote", t], ["caminhada", c]]; }

window.PLANO = [
 { semana: 1, titulo: "Semana 1 — Sair do sofá", foco: "Criar o hábito sem se quebrar. Ritmo de conversa: se não consegue falar uma frase curta, diminua.", treinos: [
  treino("Treino A", 28, "Aquecimento 5 min caminhando + 6× (1 min trote leve + 2 min caminhada) + 5 min caminhada final", A5.concat(rep(6, tc(1, 2)), F5)),
  treino("Treino B", 28, "Aquecimento 5 min + 6× (1 min trote leve + 2 min caminhada) + 5 min caminhada final. Repita sem pressa de evoluir.", A5.concat(rep(6, tc(1, 2)), F5)),
  treino("Treino C", 31, "Aquecimento 5 min + 7× (1 min trote leve + 2 min caminhada) + 5 min caminhada final", A5.concat(rep(7, tc(1, 2)), F5)) ] },
 { semana: 2, titulo: "Semana 2 — Ganhar fôlego", foco: "O corpo aprende que o trote não é ameaça. Mantenha os ombros soltos e a passada curta.", treinos: [
  treino("Treino A", 31, "Aquecimento 5 min + 6× (1 min 30 s trote + 2 min caminhada) + 5 min final", A5.concat(rep(6, tc(1.5, 2)), F5)),
  treino("Treino B", 31, "Aquecimento 5 min + 6× (1 min 30 s trote + 2 min caminhada) + 5 min final", A5.concat(rep(6, tc(1.5, 2)), F5)),
  treino("Treino C", 34, "Aquecimento 5 min + 7× (1 min 30 s trote + 2 min caminhada) + 5 min final", A5.concat(rep(7, tc(1.5, 2)), F5)) ] },
 { semana: 3, titulo: "Semana 3 — Dobrar o trote", foco: "Agora o trote dura o mesmo que a caminhada. Respire pelo nariz e pela boca, sem prender o ar.", treinos: [
  treino("Treino A", 38, "Aquecimento 5 min + 7× (2 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(7, tc(2, 2)), F5)),
  treino("Treino B", 34, "Aquecimento 5 min + 6× (2 min trote + 2 min caminhada) + 5 min final (dia mais leve)", A5.concat(rep(6, tc(2, 2)), F5)),
  treino("Treino C", 38, "Aquecimento 5 min + 7× (2 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(7, tc(2, 2)), F5)) ] },
 { semana: 4, titulo: "Semana 4 — Consolidar", foco: "Semana de firmar a base. Se estiver muito cansado, repita a semana 3 — repetir não é fracassar.", treinos: [
  treino("Treino A", 40, "Aquecimento 5 min + 6× (3 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(6, tc(3, 2)), F5)),
  treino("Treino B", 35, "Aquecimento 5 min + 5× (3 min trote + 2 min caminhada) + 5 min final (dia mais leve)", A5.concat(rep(5, tc(3, 2)), F5)),
  treino("Treino C", 40, "Aquecimento 5 min + 6× (3 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(6, tc(3, 2)), F5)) ] },
 { semana: 5, titulo: "Semana 5 — Blocos de 5", foco: "Você já corre mais do que caminha. Comemore: metade do caminho ficou para trás.", treinos: [
  treino("Treino A", 45, "Aquecimento 5 min + 5× (5 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(5, tc(5, 2)), F5)),
  treino("Treino B", 38, "Aquecimento 5 min + 4× (5 min trote + 2 min caminhada) + 5 min final (dia mais leve)", A5.concat(rep(4, tc(5, 2)), F5)),
  treino("Treino C", 45, "Aquecimento 5 min + 5× (5 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(5, tc(5, 2)), F5)) ] },
 { semana: 6, titulo: "Semana 6 — Quase contínuo", foco: "Blocos longos, pausas curtas. A cabeça desiste antes das pernas: divida o bloco em pedaços mentais.", treinos: [
  treino("Treino A", 50, "Aquecimento 5 min + 4× (8 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(4, tc(8, 2)), F5)),
  treino("Treino B", 40, "Aquecimento 5 min + 3× (8 min trote + 2 min caminhada) + 5 min final (dia mais leve)", A5.concat(rep(3, tc(8, 2)), F5)),
  treino("Treino C", 43, "Aquecimento 5 min + 2× (12 min trote + 2 min caminhada) + 5 min final", A5.concat(rep(2, tc(12, 2)), F5)) ] },
 { semana: 7, titulo: "Semana 7 — Reta final", foco: "Você está a um passo de correr sem parar. Durma bem e não teste velocidade agora.", treinos: [
  treino("Treino A", 37, "Aquecimento 5 min + 15 min trote + 2 min caminhada + 10 min trote + 5 min final", A5.concat([["trote", 15], ["caminhada", 2], ["trote", 10]], F5)),
  treino("Treino B", 30, "Aquecimento 5 min + 20 min trote contínuo em ritmo bem confortável + 5 min final. Se precisar, caminhe 1 min no meio.", A5.concat([["trote", 20]], F5)),
  treino("Treino C", 35, "Aquecimento 5 min + 25 min trote contínuo confortável + 5 min final", A5.concat([["trote", 25]], F5)) ] },
 { semana: 8, titulo: "Semana 8 — Os seus 5km", foco: "Semana do desafio. Chegue descansado, comece mais devagar do que acha que precisa e termine orgulhoso.", treinos: [
  treino("Treino A", 30, "Aquecimento 5 min + 20 min trote leve e solto + 5 min final (ativação, sem forçar)", A5.concat([["trote", 20]], F5)),
  treino("Treino B", 30, "Caminhada leve de 20–30 min + mobilidade. Dia de guardar energia.", [["caminhada", 25], ["mobilidade", 5]]),
  treino("Desafio 5km", 50, "Aquecimento 5 min caminhando + 5 km no seu ritmo, trotando e caminhando quando precisar + 5 min caminhada final. Tempo não importa: completar importa.", A5.concat([["trote", 40]], F5)) ] }
];

window.FORCA = [
 { id: "A", titulo: "Força A — Pernas e panturrilha (10–15 min)", quando: "Num dia sem corrida, ex.: terça ou quinta.", exercicios: [
  { nome: "Agachamento na cadeira", dose: "2× 8–12 repetições", como: "Sente e levante da cadeira sem usar as mãos, devagar. Joelho alinhado com o pé." },
  { nome: "Elevação de panturrilha", dose: "2× 12–15 repetições", como: "Em pé, apoiado na parede, suba na ponta dos pés e desça devagar." },
  { nome: "Ponte de glúteo", dose: "2× 10–12 repetições", como: "Deitado, joelhos dobrados, eleve o quadril e segure 2 segundos no topo." },
  { nome: "Marcha no lugar", dose: "2× 1 minuto", como: "Joelhos até a altura do quadril, braços balançando. Ritmo confortável." } ] },
 { id: "B", titulo: "Força B — Quadril, core e mobilidade (10–15 min)", quando: "No outro dia sem corrida, com pelo menos 1 dia de intervalo da Força A.", exercicios: [
  { nome: "Abertura lateral de perna em pé", dose: "2× 10 de cada lado", como: "Apoiado na parede, afaste a perna para o lado sem girar o tronco." },
  { nome: "Prancha apoiada (parede ou sofá)", dose: "3× 20–40 segundos", como: "Corpo reto, barriga firme, respirando. Pare se a lombar doer." },
  { nome: "Equilíbrio em um pé só", dose: "2× 30 segundos de cada lado", como: "Perto de um apoio. Olhe para um ponto fixo. Ajuda tornozelo e joelho." },
  { nome: "Mobilidade de tornozelo e quadril", dose: "2 minutos", como: "Círculos lentos com o pé e abertura suave do quadril, sem forçar." } ] }
];

window.POS5KM = [
 { semana: "Semana 9", plano: "2 treinos de 20 min trote leve + 1 caminhada longa de 40 min. Comemore e descanse." },
 { semana: "Semana 10", plano: "3 treinos: 20, 25 e 30 min de trote confortável, com caminhada quando precisar." },
 { semana: "Semana 11", plano: "3 treinos: 25 min, 20 min com 4 acelerações leves de 1 min, e 35 min tranquilo." },
 { semana: "Semana 12", plano: "Repita seus 5km no mesmo percurso do desafio e compare distância, esforço e sensação no Registro." }
];

window.NIVEIS = [
 { id: "sedentario", rotulo: "Sedentário(a): quase não caminho", semana: 1, nota: "Comece na semana 1, sem pressa. O primeiro trote é de só 1 minuto." },
 { id: "caminho", rotulo: "Caminho no dia a dia, mas não corro", semana: 1, nota: "Comece na semana 1. Se os 3 treinos forem leves (esforço até 4), o app mantém o plano — sem pular etapa." },
 { id: "troto-pouco", rotulo: "Já troto até 10 minutos", semana: 3, nota: "Entrada sugerida: semana 3. As semanas 1–2 ficam marcadas como puladas pelo diagnóstico." },
 { id: "troto-20", rotulo: "Já troto 20 minutos ou mais", semana: 5, nota: "Entrada sugerida: semana 5. Se sentir que foi fácil demais, repita a semana em vez de acelerar." }
];
