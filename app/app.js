/* Do Sofá aos 5km — app-guia v2
   Hoje (diagnóstico + treino conduzido + ajuste) · Plano · Registro · Gráficos · Força · Guia
   Dados no aparelho (localStorage). Migra v1 sem perda. */
(function () {
"use strict";
var KEY = "do-sofa-aos-5km-v2", KEY1 = "do-sofa-aos-5km-v1";
var PLANO = window.PLANO, FORCA = window.FORCA, POS = window.POS5KM, NIVEIS = window.NIVEIS;
var TOTAL = PLANO.reduce(function (a, s) { return a + s.treinos.length; }, 0);
var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
var TIPOS = { treino: "Treino do plano", corrida: "Corrida/trote", caminhada: "Caminhada", forca: "Força", mobilidade: "Mobilidade", teste12: "Teste de 12 min", desafio: "Desafio 5km", nota: "Nota" };

function hojeISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function fmtData(iso) { if (!iso) return ""; var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; }
function fmtNum(n, casas) { if (n == null || isNaN(n)) return "—"; return n.toFixed(casas == null ? 1 : casas).replace(".", ","); }

function estadoPadrao() {
  return { diag: null, feitos: {}, pulados: {}, registros: [], forcaFeitos: {}, leveProximo: false, ajusteVisto: "", desafio: null };
}
function migrar() {
  try {
    var v2 = localStorage.getItem(KEY);
    if (v2) { var s = JSON.parse(v2); var p = estadoPadrao(); for (var k in p) if (s[k] === undefined) s[k] = p[k]; return s; }
    var s2 = estadoPadrao();
    var v1raw = localStorage.getItem(KEY1);
    if (v1raw) {
      var v1 = JSON.parse(v1raw);
      s2.feitos = v1.feitos || {};
      if (v1.sensacao || v1.nota) {
        s2.registros.push({ id: "mig1", data: hojeISO(), tipo: "nota", titulo: "Registro da versão anterior", distancia: null, minutos: null, troteContinuo: null, esforco: null, dor: null, dorLocal: "", sensacao: v1.sensacao || "", nota: v1.nota || "", semana: null });
      }
    }
    return s2;
  } catch (e) { return estadoPadrao(); }
}
var state = migrar();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
save();

/* ---------- lógica do plano ---------- */
function semanaEntrada() { return state.diag && state.diag.semanaEntrada ? state.diag.semanaEntrada : 1; }
function idTreino(sem, i) { return sem + "-" + i; }
function proximoTreino() {
  for (var s = 0; s < PLANO.length; s++) {
    if (PLANO[s].semana < semanaEntrada()) continue;
    for (var i = 0; i < PLANO[s].treinos.length; i++) {
      var id = idTreino(PLANO[s].semana, i);
      if (!state.feitos[id] && !state.pulados[id]) return { semana: PLANO[s], indice: i, treino: PLANO[s].treinos[i], id: id };
    }
  }
  return null;
}
function feitosCount() { return Object.keys(state.feitos).filter(function (k) { return state.feitos[k]; }).length; }
function totalValido() { return TOTAL - PLANO.filter(function (s) { return s.semana < semanaEntrada(); }).length * 3; }
function sequencia() {
  var n = 0;
  for (var s = 0; s < PLANO.length; s++) {
    if (PLANO[s].semana < semanaEntrada()) continue;
    for (var i = 0; i < 3; i++) { if (state.feitos[idTreino(PLANO[s].semana, i)]) n++; else return n; }
  }
  return n;
}
function maiorTroteContinuo() {
  var m = 0;
  state.registros.forEach(function (r) { if (r.troteContinuo && r.troteContinuo > m) m = r.troteContinuo; });
  return m;
}
function blocosLeves(blocos) {
  // versão leve: metade do trote vira caminhada (mín. 1 min de trote por bloco)
  return blocos.map(function (b) {
    if (b[0] !== "trote") return b;
    return ["trote", Math.max(1, Math.round(b[1] / 2 * 2) / 2)];
  });
}
function blocos20min(blocos) {
  var total = blocos.reduce(function (a, b) { return a + b[1]; }, 0);
  if (total <= 20) return blocos;
  var fator = 20 / total, out = [];
  blocos.forEach(function (b) {
    var m = Math.max(0.5, Math.round(b[1] * fator * 2) / 2);
    out.push([b[0], m]);
  });
  return out;
}
function blocosDiaRuim() { return [["caminhada", 15], ["mobilidade", 5]]; }
function maiorBlocoTrote(blocos) {
  var m = 0; blocos.forEach(function (b) { if (b[0] === "trote" && b[1] > m) m = b[1]; }); return m;
}
function totalBlocos(blocos) { return blocos.reduce(function (a, b) { return a + b[1]; }, 0); }

/* Ajuste inteligente: regras transparentes a partir dos registros recentes */
function sugestaoAjuste() {
  var regs = state.registros.filter(function (r) { return r.tipo !== "nota"; }).slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  if (!regs.length) return null;
  var ultimos = regs.slice(-3);
  var chave = ultimos.map(function (r) { return r.id; }).join(",");
  if (state.ajusteVisto === chave) return null;
  var dorAlta = ultimos.filter(function (r) { return r.dor != null && r.dor >= 7; });
  var dorRepetida = ultimos.filter(function (r) { return r.dor != null && r.dor >= 4; });
  var esforcoAlto = ultimos.filter(function (r) { return r.esforco != null && r.esforco >= 9; });
  if (dorAlta.length) return { chave: chave, nivel: "vermelho", titulo: "Dor forte registrada — alivie e observe", texto: "Você registrou dor " + dorAlta[dorAlta.length - 1].dor + "/10" + (dorAlta[dorAlta.length - 1].dorLocal ? " (" + dorAlta[dorAlta.length - 1].dorLocal + ")" : "") + ". Troque o próximo treino pela versão leve ou por caminhada + mobilidade. Se a dor persistir, piorar ou mudar seu jeito de andar, procure um profissional de saúde antes de seguir." };
  if (dorRepetida.length >= 2) return { chave: chave, nivel: "ambar", titulo: "Dor repetida nos últimos treinos", texto: "Dor de 4/10 ou mais apareceu em " + dorRepetida.length + " dos últimos registros. Sugestão: repita a semana atual ou faça o próximo treino na versão leve. Repetir não é fracassar — é como o corpo consolida." };
  if (esforcoAlto.length >= 2) return { chave: chave, nivel: "ambar", titulo: "Esforço no limite, treino após treino", texto: "Esforço 9–10/10 repetido indica ritmo acima do conversável. Sugestão: próximo treino na versão leve e trote em ritmo de conversa (frase curta sem ofegar)." };
  var leves = ultimos.filter(function (r) { return r.esforco != null && r.esforco <= 4 && (r.dor == null || r.dor <= 2); });
  if (leves.length >= 2 && regs.length >= 2) return { chave: chave, nivel: "verde", titulo: "Semana leve concluída com sobra", texto: "Esforço baixo e sem dor relevante: o plano está no ritmo certo. Mantenha a progressão como está — sem pular etapa, é assim que se chega aos 5km sem se quebrar." };
  return null;
}

/* ---------- navegação ---------- */
var abaAtual = "hoje";
document.querySelectorAll(".abas button").forEach(function (b) {
  b.addEventListener("click", function () { mostrarAba(b.dataset.aba); });
});
function mostrarAba(nome) {
  abaAtual = nome;
  document.querySelectorAll(".abas button").forEach(function (b) { b.classList.toggle("ativa", b.dataset.aba === nome); });
  document.querySelectorAll(".aba").forEach(function (s) { s.classList.toggle("ativa", s.id === "aba-" + nome); });
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- topo ---------- */
function renderTopo() {
  var prox = proximoTreino();
  var feitos = feitosCount(), total = totalValido();
  document.getElementById("resumo").innerHTML =
    '<div class="resumo-card"><span class="resumo-num">' + feitos + '</span><span class="resumo-rotulo">treinos feitos</span></div>' +
    '<div class="resumo-card"><span class="resumo-num">' + (prox ? prox.semana.semana : 8) + '</span><span class="resumo-rotulo">semana atual</span></div>' +
    '<div class="resumo-card"><span class="resumo-num">' + fmtNum(maiorTroteContinuo(), 0) + ' min</span><span class="resumo-rotulo">maior trote contínuo</span></div>';
  var pct = total ? Math.round(feitos / total * 100) : 0;
  document.getElementById("barra").style.width = pct + "%";
  document.getElementById("pct").textContent = feitos + " de " + total + " treinos (" + pct + "%)" + (!prox ? " — plano completo. Você saiu do sofá!" : "") + (sequencia() ? " · sequência de " + sequencia() : "");
}

/* ---------- HOJE ---------- */
function renderHoje(el) {
  var html = "";
  if (!state.diag) html += cardDiagnostico(false);
  var ajuste = sugestaoAjuste();
  if (ajuste) {
    html += '<div class="card destaque"><span class="selo dourado">Ajuste da semana</span><h2>' + esc(ajuste.titulo) + '</h2><p>' + esc(ajuste.texto) + '</p>' +
      '<div class="botoes"><button class="btn btn-primario btn-pequeno" id="aj-leve">Usar versão leve no próximo treino</button>' +
      '<button class="btn btn-claro btn-pequeno" id="aj-repetir">Repetir a semana atual</button>' +
      '<button class="btn btn-claro btn-pequeno" id="aj-seguir">Seguir o plano como está</button></div></div>';
  }
  var prox = proximoTreino();
  if (!prox) {
    html += '<div class="card destaque"><span class="selo dourado">Plano completo</span><h2>Você completou as 8 semanas</h2>' +
      (state.desafio ? '<p>Desafio 5km registrado em ' + fmtData(state.desafio.data) + (state.desafio.distancia ? " · " + fmtNum(state.desafio.distancia) + " km" : "") + '. Agora o objetivo é não voltar ao sofá:</p>' : '<p>Registre o dia do desafio na aba Registro e siga para a manutenção:</p>') +
      '<table><tr><th>Semana</th><th>Manutenção pós-5km</th></tr>' +
      POS.map(function (p) { return "<tr><td><strong>" + p.semana + "</strong></td><td>" + esc(p.plano) + "</td></tr>"; }).join("") + "</table>" +
      '<div class="botoes"><button class="btn btn-primario" data-ir="graficos">Ver meu desenvolvimento</button><button class="btn btn-claro" data-ir="registro">Abrir registro</button></div></div>';
  } else {
    var diaHoje = DIAS[new Date().getDay()];
    var dias = state.diag && state.diag.dias ? state.diag.dias : [];
    var ehDia = dias.indexOf(diaHoje) >= 0;
    var blocos = state.leveProximo ? blocosLeves(prox.treino.blocos) : prox.treino.blocos;
    html += '<div class="card destaque"><span class="selo">' + esc(prox.semana.titulo) + '</span>' +
      '<h2>' + (ehDia ? "Hoje é dia de treino: " : "Seu próximo treino: ") + esc(prox.treino.nome) + '</h2>' +
      '<p>' + esc(prox.treino.descricao) + '</p>' +
      '<p class="muted">Tempo total ≈ ' + fmtNum(totalBlocos(blocos), 0) + ' min' + (state.leveProximo ? ' (versão leve ativada)' : '') +
      (dias.length ? ' · seus dias: ' + dias.join(", ") + (state.diag.horario ? ' às ' + esc(state.diag.horario) : '') : '') +
      (state.diag && state.diag.local ? ' · local: ' + esc(state.diag.local) : '') + '</p>' +
      (!ehDia && dias.length ? '<div class="ok">Hoje (' + diaHoje + ') não é um dos seus dias de treino. Descanso também é treino — mobilidade leve de 10 min conta como presença. Se perdeu um treino, remaneje para hoje ou amanhã, sem empilhar dois dias seguidos de corrida.</div>' : '') +
      '<h3>Separe antes de sair</h3><ul class="checklist">' +
      ["Tênis confortável (o que você já tem serve)", "Roupa leve e, se for cedo/tarde, algo que reflita luz", "Água para antes e depois (leve garrafa se passar de 40 min ou fizer calor)", "Celular no bolso: o app apita e vibra a cada troca de bloco"].map(function (i) { return '<li><label style="margin:0;font-weight:600"><input type="checkbox"> ' + i + "</label></li>"; }).join("") + "</ul>" +
      '<button class="btn btn-primario btn-bloco" id="btn-guiado">Começar treino guiado</button>' +
      '<div class="botoes">' +
      '<button class="btn btn-claro btn-pequeno" data-alt="esteira">Chuva / esteira</button>' +
      '<button class="btn btn-claro btn-pequeno" data-alt="20min">Só tenho 20 minutos</button>' +
      '<button class="btn btn-claro btn-pequeno" data-alt="diaruim">Dia ruim: caminhada + mobilidade</button>' +
      '<button class="btn btn-claro btn-pequeno" id="btn-feito-manual">Já fiz (marcar e registrar)</button></div>' +
      '<p class="muted" style="margin-top:10px">Alternativas contam como presença: o que quebra o plano não é um dia leve, é abandonar. Na esteira, use inclinação de 1% e segure o ritmo de conversa.</p></div>';
  }
  var ultimos = state.registros.slice().sort(function (a, b) { return a.data < b.data ? 1 : -1; }).slice(0, 3);
  if (ultimos.length) {
    html += '<div class="card"><h2>Últimos registros</h2>' + ultimos.map(cartaoRegistro).join("") +
      '<div class="botoes"><button class="btn btn-claro btn-pequeno" data-ir="registro">Ver todos</button><button class="btn btn-claro btn-pequeno" data-ir="graficos">Ver gráficos</button></div></div>';
  }
  if (state.diag) html += '<div class="card"><h2>Seu diagnóstico</h2><p class="muted">' + esc(resumoDiag()) + '</p><button class="btn btn-claro btn-pequeno" id="btn-rediag">Refazer diagnóstico</button></div>';
  el.innerHTML = html;
  ligarHoje(el, prox, ajuste);
}
function resumoDiag() {
  var d = state.diag; if (!d) return "";
  var nivel = NIVEIS.filter(function (n) { return n.id === d.nivel; })[0];
  return (nivel ? nivel.rotulo + ". " : "") + "Entrada na semana " + d.semanaEntrada + ". Dias: " + (d.dias && d.dias.length ? d.dias.join(", ") : "a combinar") + (d.horario ? " às " + d.horario : "") + ". Local: " + (d.local || "—") + "." + (d.limitacoes ? " Limitações declaradas: " + d.limitacoes : "");
}
function cardDiagnostico(refazer) {
  var d = state.diag || {};
  return '<div class="card destaque"><span class="selo dourado">Comece aqui</span><h2>Diagnóstico rápido (1 minuto)</h2>' +
    '<p>Responda para o app sugerir sua semana de entrada e montar sua agenda. Sem promessa médica: se você tem condição de saúde, dor no peito, falta de ar ou ficou muito tempo parado, procure um profissional de saúde antes de começar.</p>' +
    '<label for="dg-nivel">Seu nível hoje</label><select id="dg-nivel">' +
    NIVEIS.map(function (n) { return '<option value="' + n.id + '"' + (d.nivel === n.id ? " selected" : "") + ">" + esc(n.rotulo) + "</option>"; }).join("") + "</select>" +
    '<p class="muted" id="dg-nota"></p>' +
    '<label>Dias de treino (escolha 3, com descanso entre eles)</label><div class="dias">' +
    ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"].map(function (dia) {
      var marcado = d.dias && d.dias.indexOf(dia) >= 0 ? " checked" : (!d.dias && ["segunda", "quarta", "sexta"].indexOf(dia) >= 0 ? " checked" : "");
      return '<label class="dia-chip"><input type="checkbox" class="dg-dia" value="' + dia + '"' + marcado + "> " + dia + "</label>";
    }).join("") + "</div>" +
    '<div class="linha2"><div><label for="dg-horario">Horário</label><input id="dg-horario" type="time" value="' + esc(d.horario || "07:00") + '"></div>' +
    '<div><label for="dg-local">Onde você treina</label><select id="dg-local">' +
    ["Rua / calçada", "Praça / parque", "Esteira", "Pista / quadra"].map(function (l) { return '<option' + (d.local === l ? " selected" : "") + ">" + l + "</option>"; }).join("") + "</select></div></div>" +
    '<label for="dg-lim">Limitações ou cuidados (opcional)</label><input id="dg-lim" placeholder="Ex.: joelho direito sensível, pressão alta controlada" value="' + esc(d.limitacoes || "") + '">' +
    '<button class="btn btn-primario btn-bloco" id="dg-salvar">' + (refazer ? "Salvar novo diagnóstico" : "Montar meu plano") + "</button></div>";
}
function ligarDiagnostico(el) {
  var sel = el.querySelector("#dg-nivel"); if (!sel) return;
  function nota() { var n = NIVEIS.filter(function (x) { return x.id === sel.value; })[0]; el.querySelector("#dg-nota").textContent = n ? n.nota : ""; }
  sel.addEventListener("change", nota); nota();
  el.querySelector("#dg-salvar").addEventListener("click", function () {
    var nivel = NIVEIS.filter(function (x) { return x.id === sel.value; })[0];
    var dias = Array.prototype.map.call(el.querySelectorAll(".dg-dia:checked"), function (c) { return c.value; });
    if (dias.length !== 3) { alert("Escolha exatamente 3 dias de treino, com descanso entre eles (ex.: segunda, quarta e sexta)."); return; }
    var entradaAnterior = semanaEntrada();
    state.diag = { nivel: sel.value, semanaEntrada: nivel.semana, dias: dias, horario: el.querySelector("#dg-horario").value, local: el.querySelector("#dg-local").value, limitacoes: el.querySelector("#dg-lim").value.trim(), data: hojeISO() };
    // semanas anteriores à entrada ficam puladas pelo diagnóstico (não contam como feitas)
    PLANO.forEach(function (s) { if (s.semana < nivel.semana) for (var i = 0; i < 3; i++) state.pulados[idTreino(s.semana, i)] = true; });
    if (nivel.semana < entradaAnterior) PLANO.forEach(function (s) { if (s.semana >= nivel.semana) for (var i = 0; i < 3; i++) delete state.pulados[idTreino(s.semana, i)]; });
    save(); render();
  });
}
function ligarHoje(el, prox, ajuste) {
  ligarDiagnostico(el);
  el.querySelectorAll("[data-ir]").forEach(function (b) { b.addEventListener("click", function () { mostrarAba(b.dataset.ir); }); });
  var rediag = el.querySelector("#btn-rediag");
  if (rediag) rediag.addEventListener("click", function () {
    var div = document.createElement("div"); div.innerHTML = cardDiagnostico(true);
    rediag.closest(".card").replaceWith(div.firstChild); ligarDiagnostico(el);
  });
  if (ajuste) {
    el.querySelector("#aj-leve").addEventListener("click", function () { state.leveProximo = true; state.ajusteVisto = ajuste.chave; save(); render(); });
    el.querySelector("#aj-seguir").addEventListener("click", function () { state.ajusteVisto = ajuste.chave; save(); render(); });
    el.querySelector("#aj-repetir").addEventListener("click", function () {
      if (!prox) return;
      if (!confirm("Repetir a semana " + prox.semana.semana + "? Os treinos marcados dela voltam a ficar pendentes; seus registros continuam guardados.")) return;
      for (var i = 0; i < 3; i++) delete state.feitos[idTreino(prox.semana.semana, i)];
      state.ajusteVisto = ajuste.chave; save(); render();
    });
  }
  if (!prox) return;
  var blocosBase = state.leveProximo ? blocosLeves(prox.treino.blocos) : prox.treino.blocos;
  el.querySelector("#btn-guiado").addEventListener("click", function () {
    iniciarGuiado({ titulo: prox.semana.titulo + " · " + prox.treino.nome, blocos: blocosBase, id: prox.id, semana: prox.semana.semana, tipo: prox.treino.nome === "Desafio 5km" ? "desafio" : "treino" });
  });
  el.querySelectorAll("[data-alt]").forEach(function (b) {
    b.addEventListener("click", function () {
      var alt = b.dataset.alt;
      if (alt === "esteira") iniciarGuiado({ titulo: prox.treino.nome + " (esteira/chuva)", blocos: blocosBase, id: prox.id, semana: prox.semana.semana, tipo: "treino", notaAlt: "Feito na esteira/chuva, inclinação 1%." });
      if (alt === "20min") iniciarGuiado({ titulo: prox.treino.nome + " (versão 20 min)", blocos: blocos20min(blocosBase), id: prox.id, semana: prox.semana.semana, tipo: "treino", notaAlt: "Versão de 20 minutos." });
      if (alt === "diaruim") iniciarGuiado({ titulo: "Dia ruim: caminhada + mobilidade", blocos: blocosDiaRuim(), id: null, semana: prox.semana.semana, tipo: "mobilidade", notaAlt: "Dia ruim: presença sem forçar. O treino do plano continua pendente." });
    });
  });
  el.querySelector("#btn-feito-manual").addEventListener("click", function () {
    abrirRegistroPrefill({ tipo: prox.treino.nome === "Desafio 5km" ? "desafio" : "treino", titulo: prox.semana.titulo + " · " + prox.treino.nome, minutos: prox.treino.min, troteContinuo: maiorBlocoTrote(prox.treino.blocos), semana: prox.semana.semana, idTreino: prox.id });
  });
}

/* ---------- PLANO ---------- */
function renderPlano(el) {
  var prox = proximoTreino();
  el.innerHTML = PLANO.map(function (s) {
    var pulada = s.semana < semanaEntrada();
    return '<div class="card"><h2>' + esc(s.titulo) + (pulada ? ' <span class="min">(pulada pelo diagnóstico)</span>' : "") + '</h2><p class="muted">' + esc(s.foco) + "</p>" +
      s.treinos.map(function (t, i) {
        var id = idTreino(s.semana, i), feito = !!state.feitos[id];
        var ehProx = prox && prox.id === id;
        return '<div class="treino' + (feito ? " feito" : "") + (ehProx ? " proximo" : "") + '"><h3>' + (feito ? "Feito · " : ehProx ? "Próximo · " : "") + esc(t.nome) + ' <span class="min">≈ ' + t.min + ' min · maior bloco de trote: ' + fmtNum(maiorBlocoTrote(t.blocos), 1) + ' min</span></h3><p>' + esc(t.descricao) + '</p>' +
          '<div class="botoes"><button class="btn btn-primario btn-pequeno" data-guiar="' + id + '">Treino guiado</button>' +
          '<button class="btn btn-claro btn-pequeno" data-marcar="' + id + '">' + (feito ? "Desmarcar" : "Marcar feito e registrar") + "</button></div></div>";
      }).join("") + "</div>";
  }).join("") +
  '<div class="card"><h2>Perdeu um treino?</h2><p>Remaneje para o dia seguinte ou pule e siga a ordem — nunca empilhe dois dias seguidos de corrida para "compensar". Perdeu a semana toda? Repita a semana em que parou. O plano espera você; o sofá é que não pode vencer.</p>' +
  '<button class="btn btn-claro btn-pequeno" id="btn-reiniciar">Reiniciar plano (mantém registros)</button></div>';
  el.querySelectorAll("[data-guiar]").forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.dataset.guiar.split("-"), s = PLANO[+p[0] - 1], t = s.treinos[+p[1]];
      iniciarGuiado({ titulo: s.titulo + " · " + t.nome, blocos: t.blocos, id: b.dataset.guiar, semana: s.semana, tipo: t.nome === "Desafio 5km" ? "desafio" : "treino" });
    });
  });
  el.querySelectorAll("[data-marcar]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.dataset.marcar;
      if (state.feitos[id]) { delete state.feitos[id]; save(); render(); return; }
      var p = id.split("-"), s = PLANO[+p[0] - 1], t = s.treinos[+p[1]];
      abrirRegistroPrefill({ tipo: t.nome === "Desafio 5km" ? "desafio" : "treino", titulo: s.titulo + " · " + t.nome, minutos: t.min, troteContinuo: maiorBlocoTrote(t.blocos), semana: s.semana, idTreino: id });
    });
  });
  el.querySelector("#btn-reiniciar").addEventListener("click", function () {
    if (!confirm("Reiniciar o plano? Treinos marcados são apagados; diagnóstico e registros (histórico e gráficos) são mantidos.")) return;
    state.feitos = {}; state.leveProximo = false; state.desafio = null; save(); render();
  });
}

/* ---------- REGISTRO ---------- */
var prefill = null, editandoId = null, filtroTipo = "todos";
function abrirRegistroPrefill(p) { prefill = p; editandoId = null; mostrarAba("registro"); }
function cartaoRegistro(r, botoes) {
  var mets = [];
  if (r.distancia) mets.push(fmtNum(r.distancia) + " km");
  if (r.minutos) mets.push(fmtNum(r.minutos, 0) + " min");
  if (r.distancia && r.minutos) mets.push("ritmo " + fmtNum(r.minutos / r.distancia) + " min/km");
  if (r.troteContinuo) mets.push("trote contínuo " + fmtNum(r.troteContinuo, 1) + " min");
  if (r.esforco != null) mets.push("esforço " + r.esforco + "/10");
  return '<div class="registro"><h3>' + esc(r.titulo || TIPOS[r.tipo] || r.tipo) + '</h3><p class="muted">' + fmtData(r.data) + " · " + esc(TIPOS[r.tipo] || r.tipo) + (r.semana ? " · semana " + r.semana : "") + "</p>" +
    (mets.length ? '<div class="metricas">' + mets.map(function (m) { return '<span class="metrica">' + m + "</span>"; }).join("") +
      (r.dor != null && r.dor > 0 ? '<span class="metrica dor">dor ' + r.dor + "/10" + (r.dorLocal ? " · " + esc(r.dorLocal) : "") + "</span>" : "") + "</div>" : "") +
    (r.sensacao ? "<p>Sensação: " + esc(r.sensacao) + "</p>" : "") +
    (r.nota ? '<p class="muted">' + esc(r.nota) + "</p>" : "") + (botoes || "") + "</div>";
}
function formularioRegistro() {
  var p = prefill || {};
  var r = editandoId ? state.registros.filter(function (x) { return x.id === editandoId; })[0] || {} : {};
  var v = function (campo, padrao) { return esc(r[campo] != null ? r[campo] : (p[campo] != null ? p[campo] : (padrao || ""))); };
  return '<div class="card destaque"><h2>' + (editandoId ? "Editar registro" : prefill ? "Registrar treino concluído" : "Novo registro") + "</h2>" +
    '<p class="muted">Esforço e dor registrados treino a treino são o que alimenta o ajuste da semana e os gráficos. Distância é opcional — se não souber, deixe em branco.</p>' +
    '<div class="linha2"><div><label for="rg-data">Data</label><input id="rg-data" type="date" value="' + v("data", hojeISO()) + '"></div>' +
    '<div><label for="rg-tipo">Tipo</label><select id="rg-tipo">' +
    Object.keys(TIPOS).map(function (t) { return '<option value="' + t + '"' + ((r.tipo || p.tipo || "treino") === t ? " selected" : "") + ">" + TIPOS[t] + "</option>"; }).join("") + "</select></div></div>" +
    '<label for="rg-titulo">Título</label><input id="rg-titulo" placeholder="Ex.: Semana 3 · Treino B" value="' + v("titulo") + '">' +
    '<div class="linha2"><div><label for="rg-dist">Distância (km, opcional)</label><input id="rg-dist" inputmode="decimal" placeholder="Ex.: 3,2" value="' + v("distancia") + '"></div>' +
    '<div><label for="rg-min">Tempo total (min)</label><input id="rg-min" inputmode="decimal" placeholder="Ex.: 34" value="' + v("minutos") + '"></div></div>' +
    '<div class="linha2"><div><label for="rg-trote">Maior trote contínuo (min)</label><input id="rg-trote" inputmode="decimal" placeholder="Ex.: 5" value="' + v("troteContinuo") + '"></div>' +
    '<div><label for="rg-semana">Semana do plano</label><input id="rg-semana" inputmode="numeric" placeholder="1–8" value="' + v("semana") + '"></div></div>' +
    '<div class="linha2"><div><label for="rg-esforco">Esforço (1 leve – 10 máximo)</label><input id="rg-esforco" type="number" min="1" max="10" placeholder="Ex.: 6" value="' + v("esforco") + '"></div>' +
    '<div><label for="rg-dor">Dor (0 nenhuma – 10 forte)</label><input id="rg-dor" type="number" min="0" max="10" placeholder="Ex.: 0" value="' + v("dor") + '"></div></div>' +
    '<label for="rg-dorlocal">Onde doeu (se doeu)</label><input id="rg-dorlocal" placeholder="Ex.: panturrilha direita, joelho" value="' + v("dorLocal") + '">' +
    '<label for="rg-sensacao">Sensação</label><select id="rg-sensacao"><option value="">Escolha…</option>' +
    ["Leve, sobrou fôlego", "Cansado, mas completei", "Muito difícil, caminhei mais", "Senti dor (vou observar)"].map(function (s) { return "<option" + ((r.sensacao || "") === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select>" +
    '<label for="rg-nota">Vitória ou observação</label><textarea id="rg-nota" rows="2" placeholder="Ex.: corri 5 min sem parar pela primeira vez!">' + v("nota", p.notaAlt || "") + "</textarea>" +
    '<button class="btn btn-primario btn-bloco" id="rg-salvar">Salvar registro</button>' +
    (prefill || editandoId ? '<button class="btn btn-claro btn-bloco" id="rg-cancelar">Cancelar</button>' : "") + "</div>";
}
function renderRegistro(el) {
  var regs = state.registros.slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
  var filtrados = filtroTipo === "todos" ? regs : regs.filter(function (r) { return r.tipo === filtroTipo; });
  el.innerHTML = formularioRegistro() +
    '<div class="card"><h2>Histórico (' + regs.length + ' registro' + (regs.length === 1 ? "" : "s") + ')</h2>' +
    '<label for="rg-filtro">Filtrar por tipo</label><select id="rg-filtro"><option value="todos">Todos</option>' +
    Object.keys(TIPOS).map(function (t) { return '<option value="' + t + '"' + (filtroTipo === t ? " selected" : "") + ">" + TIPOS[t] + "</option>"; }).join("") + "</select>" +
    (filtrados.length ? filtrados.map(function (r) {
      return cartaoRegistro(r, '<div class="botoes"><button class="btn btn-claro btn-pequeno" data-editar="' + r.id + '">Editar</button><button class="btn btn-remover btn-pequeno" data-excluir="' + r.id + '">Excluir</button></div>');
    }).join("") : '<p class="muted">Nenhum registro ainda. Faça o treino de hoje na aba Hoje ou registre um treino feito por fora aqui em cima — cada registro vira um ponto nos gráficos.</p>') +
    '<div class="botoes"><button class="btn btn-claro btn-pequeno" id="rg-exportar">Exportar registros (JSON)</button></div>' +
    '<p class="muted">Teste de 12 minutos: registre como tipo "Teste de 12 min" no início e no fim do plano, com a distância percorrida caminhando/trotando em 12 min. A comparação aparece nos Gráficos.</p></div>';
  el.querySelector("#rg-filtro").addEventListener("change", function (e) { filtroTipo = e.target.value; render(); });
  var cancelar = el.querySelector("#rg-cancelar");
  if (cancelar) cancelar.addEventListener("click", function () { prefill = null; editandoId = null; render(); });
  el.querySelector("#rg-salvar").addEventListener("click", function () {
    var g = function (id) { return el.querySelector(id).value.trim(); };
    var reg = {
      id: editandoId || ("r" + Date.now()),
      data: g("#rg-data") || hojeISO(), tipo: g("#rg-tipo"), titulo: g("#rg-titulo") || TIPOS[g("#rg-tipo")],
      distancia: num(g("#rg-dist")), minutos: num(g("#rg-min")), troteContinuo: num(g("#rg-trote")),
      semana: num(g("#rg-semana")), esforco: num(g("#rg-esforco")), dor: num(g("#rg-dor")),
      dorLocal: g("#rg-dorlocal"), sensacao: g("#rg-sensacao"), nota: g("#rg-nota")
    };
    if (reg.esforco != null) reg.esforco = Math.min(10, Math.max(1, reg.esforco));
    if (reg.dor != null) reg.dor = Math.min(10, Math.max(0, reg.dor));
    if (editandoId) state.registros = state.registros.map(function (x) { return x.id === editandoId ? reg : x; });
    else state.registros.push(reg);
    if (prefill && prefill.idTreino) { state.feitos[prefill.idTreino] = true; state.leveProximo = false; }
    if (reg.tipo === "desafio") state.desafio = { data: reg.data, distancia: reg.distancia, minutos: reg.minutos };
    prefill = null; editandoId = null; save(); render();
  });
  el.querySelectorAll("[data-editar]").forEach(function (b) { b.addEventListener("click", function () { editandoId = b.dataset.editar; prefill = null; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }); });
  el.querySelectorAll("[data-excluir]").forEach(function (b) { b.addEventListener("click", function () {
    if (!confirm("Excluir este registro? Ele sai do histórico e dos gráficos.")) return;
    state.registros = state.registros.filter(function (x) { return x.id !== b.dataset.excluir; }); save(); render();
  }); });
  el.querySelector("#rg-exportar").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify({ produto: "Do Sofá aos 5km", exportadoEm: hojeISO(), registros: state.registros }, null, 2)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "do-sofa-aos-5km-registros.json"; a.click(); URL.revokeObjectURL(a.href);
  });
}

/* ---------- GRÁFICOS ---------- */
function graficoLinha(pontos, cor, rotuloY, maxFixo) {
  // pontos: [{x: rotulo, y: numero}]
  var W = 640, H = 240, P = { e: 44, d: 14, t: 16, b: 34 };
  var max = maxFixo || Math.ceil(Math.max.apply(null, pontos.map(function (p) { return p.y; }).concat([1])) * 1.15);
  var iw = W - P.e - P.d, ih = H - P.t - P.b;
  var X = function (i) { return P.e + (pontos.length === 1 ? iw / 2 : iw * i / (pontos.length - 1)); };
  var Y = function (v) { return P.t + ih - ih * v / max; };
  var grade = [0, 0.5, 1].map(function (f) {
    var v = max * f, y = Y(v);
    return '<line x1="' + P.e + '" y1="' + y + '" x2="' + (W - P.d) + '" y2="' + y + '" stroke="#dbe2ee"/><text x="' + (P.e - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#5b6b82">' + fmtNum(v, v % 1 ? 1 : 0) + "</text>";
  }).join("");
  var linha = pontos.map(function (p, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1); }).join(" ");
  var circulos = pontos.map(function (p, i) { return '<circle cx="' + X(i) + '" cy="' + Y(p.y) + '" r="4.5" fill="' + cor + '"><title>' + esc(p.x) + ": " + fmtNum(p.y) + " " + rotuloY + "</title></circle>"; }).join("");
  var rotulos = pontos.map(function (p, i) {
    if (pontos.length > 8 && i % Math.ceil(pontos.length / 8) !== 0 && i !== pontos.length - 1) return "";
    return '<text x="' + X(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#5b6b82">' + esc(p.x) + "</text>";
  }).join("");
  return '<svg class="grafico" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Gráfico: ' + esc(rotuloY) + '">' + grade +
    '<path d="' + linha + '" fill="none" stroke="' + cor + '" stroke-width="3" stroke-linejoin="round"/>' + circulos + rotulos + "</svg>";
}
function graficoBarras(itens, cor, rotuloY) {
  var W = 640, H = 240, P = { e: 44, d: 14, t: 16, b: 34 };
  var max = Math.ceil(Math.max.apply(null, itens.map(function (p) { return p.y; }).concat([1])) * 1.15);
  var iw = W - P.e - P.d, ih = H - P.t - P.b, bw = iw / itens.length;
  var grade = [0, 0.5, 1].map(function (f) {
    var v = max * f, y = P.t + ih - ih * f;
    return '<line x1="' + P.e + '" y1="' + y + '" x2="' + (W - P.d) + '" y2="' + y + '" stroke="#dbe2ee"/><text x="' + (P.e - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#5b6b82">' + fmtNum(v, v % 1 ? 1 : 0) + "</text>";
  }).join("");
  var barras = itens.map(function (p, i) {
    var h = ih * p.y / max, x = P.e + bw * i + bw * 0.18, y = P.t + ih - h;
    return '<rect x="' + x + '" y="' + y + '" width="' + bw * 0.64 + '" height="' + h + '" rx="5" fill="' + cor + '"><title>' + esc(p.x) + ": " + fmtNum(p.y) + " " + rotuloY + "</title></rect>" +
      (p.y ? '<text x="' + (x + bw * 0.32) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0b1f3a">' + fmtNum(p.y, p.y % 1 ? 1 : 0) + "</text>" : "") +
      '<text x="' + (x + bw * 0.32) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#5b6b82">' + esc(p.x) + "</text>";
  }).join("");
  return '<svg class="grafico" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Gráfico de barras: ' + esc(rotuloY) + '">' + grade + barras + "</svg>";
}
function renderGraficos(el) {
  var regs = state.registros.filter(function (r) { return r.tipo !== "nota"; }).slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  var km = regs.reduce(function (a, r) { return a + (r.distancia || 0); }, 0);
  var minutos = regs.reduce(function (a, r) { return a + (r.minutos || 0); }, 0);
  var comEsforco = regs.filter(function (r) { return r.esforco != null; });
  var esforcoMedio = comEsforco.length ? comEsforco.reduce(function (a, r) { return a + r.esforco; }, 0) / comEsforco.length : null;
  var testes = regs.filter(function (r) { return r.tipo === "teste12" && r.distancia; });
  var html = '<div class="stats">' +
    '<div class="stat"><b>' + regs.length + '</b><span>treinos registrados</span></div>' +
    '<div class="stat"><b>' + fmtNum(km) + ' km</b><span>distância total</span></div>' +
    '<div class="stat"><b>' + fmtNum(minutos, 0) + ' min</b><span>tempo em movimento</span></div>' +
    '<div class="stat"><b>' + fmtNum(maiorTroteContinuo(), 0) + ' min</b><span>maior trote contínuo</span></div>' +
    '<div class="stat"><b>' + feitosCount() + "/" + totalValido() + '</b><span>treinos do plano</span></div>' +
    '<div class="stat"><b>' + sequencia() + '</b><span>sequência sem falhar</span></div>' +
    '<div class="stat"><b>' + (esforcoMedio == null ? "—" : fmtNum(esforcoMedio)) + '</b><span>esforço médio (1–10)</span></div>' +
    '<div class="stat"><b>' + (state.desafio ? fmtData(state.desafio.data) : "—") + '</b><span>dia do desafio 5km</span></div></div>';
  if (!regs.length) {
    html += '<div class="card"><h2>Seu desenvolvimento aparece aqui</h2><p>Ainda não há registros. Faça o treino de hoje ou registre um treino na aba Registro: cada registro vira ponto nos gráficos de esforço, trote contínuo, distância e minutos por semana.</p><button class="btn btn-primario" data-ir="hoje">Ir para o treino de hoje</button></div>';
    el.innerHTML = html;
    el.querySelector("[data-ir]").addEventListener("click", function () { mostrarAba("hoje"); });
    return;
  }
  var rotulo = function (r) { var p = r.data.split("-"); return p[2] + "/" + p[1]; };
  var pEsforco = comEsforco.map(function (r) { return { x: rotulo(r), y: r.esforco }; });
  var pTrote = regs.filter(function (r) { return r.troteContinuo; }).map(function (r) { return { x: rotulo(r), y: r.troteContinuo }; });
  var pDist = regs.filter(function (r) { return r.distancia; }).map(function (r) { return { x: rotulo(r), y: r.distancia }; });
  var porSemana = [1, 2, 3, 4, 5, 6, 7, 8].map(function (s) {
    return { x: "S" + s, y: regs.filter(function (r) { return r.semana === s; }).reduce(function (a, r) { return a + (r.minutos || 0); }, 0) };
  });
  var treinosSemana = [1, 2, 3, 4, 5, 6, 7, 8].map(function (s) {
    return { x: "S" + s, y: [0, 1, 2].filter(function (i) { return state.feitos[idTreino(s, i)]; }).length };
  });
  if (pTrote.length) html += '<div class="card"><h2>Maior trote contínuo por treino (min)</h2>' + graficoLinha(pTrote, "#c9a227", "min") + '<p class="legenda">A linha que mais importa: de 1 minuto na semana 1 até os blocos longos da reta final.</p></div>';
  if (pEsforco.length) html += '<div class="card"><h2>Esforço por treino (1–10)</h2>' + graficoLinha(pEsforco, "#0b1f3a", "/10", 10) + '<p class="legenda">Esforço estável enquanto o trote cresce = você está ficando mais forte. Picos repetidos em 9–10 pedem versão leve.</p></div>';
  if (pDist.length) html += '<div class="card"><h2>Distância por treino (km)</h2>' + graficoBarras(pDist, "#12294a", "km") + "</div>";
  html += '<div class="card"><h2>Minutos em movimento por semana do plano</h2>' + graficoBarras(porSemana, "#c9a227", "min") + '<p class="legenda">Soma dos minutos registrados em cada semana (campo "semana do plano" do registro).</p></div>';
  html += '<div class="card"><h2>Treinos do plano feitos por semana</h2>' + graficoBarras(treinosSemana, "#1e6b3a", "treinos") + '<p class="legenda">Meta: 3 por semana, com descanso entre eles.</p></div>';
  if (testes.length) {
    var ini = testes[0], fim = testes[testes.length - 1];
    html += '<div class="card"><h2>Teste de 12 minutos</h2><table><tr><th></th><th>Data</th><th>Distância em 12 min</th></tr>' +
      "<tr><td>Inicial</td><td>" + fmtData(ini.data) + "</td><td>" + fmtNum(ini.distancia, 2) + " km</td></tr>" +
      (testes.length > 1 ? "<tr><td>Mais recente</td><td>" + fmtData(fim.data) + "</td><td>" + fmtNum(fim.distancia, 2) + " km (" + (fim.distancia >= ini.distancia ? "+" : "") + fmtNum(fim.distancia - ini.distancia, 2) + " km)</td></tr>" : "") +
      '</table><p class="muted">Mesmo percurso e mesmo horário, se possível, para comparar com justiça.</p></div>';
  } else {
    html += '<div class="card"><h2>Teste de 12 minutos</h2><p>Antes de começar (ou hoje), caminhe/trote 12 minutos no seu ritmo e registre a distância como tipo "Teste de 12 min". Repita no fim das 8 semanas e compare aqui.</p><button class="btn btn-claro btn-pequeno" id="btn-teste">Registrar teste de 12 min</button></div>';
  }
  el.innerHTML = html;
  var bt = el.querySelector("#btn-teste");
  if (bt) bt.addEventListener("click", function () { abrirRegistroPrefill({ tipo: "teste12", titulo: "Teste de 12 minutos", minutos: 12 }); });
}

/* ---------- FORÇA ---------- */
function renderForca(el) {
  el.innerHTML = '<div class="card"><h2>Força e mobilidade, 2× por semana</h2><p>Sessões curtas (10–15 min), sem equipamento, nos dias sem corrida. Pernas, panturrilha, quadril e core fortes protegem joelho e tornozelo quando o trote cresce. Dor articular durante o exercício: pare aquele movimento e observe.</p></div>' +
    FORCA.map(function (sessao) {
      var feitas = Object.keys(state.forcaFeitos).filter(function (k) { return k.indexOf(sessao.id + "-") === 0 && state.forcaFeitos[k]; }).length;
      return '<div class="card"><span class="selo">' + esc(sessao.quando) + "</span><h2>" + esc(sessao.titulo) + '</h2><p class="muted">Sessões registradas: ' + feitas + "</p>" +
        sessao.exercicios.map(function (ex, i) {
          return '<div class="treino"><h3>' + (i + 1) + ". " + esc(ex.nome) + ' <span class="min">' + esc(ex.dose) + "</span></h3><p>" + esc(ex.como) + "</p></div>";
        }).join("") +
        '<button class="btn btn-primario btn-bloco" data-forca="' + sessao.id + '">Fiz esta sessão — registrar</button></div>';
    }).join("");
  el.querySelectorAll("[data-forca]").forEach(function (b) {
    b.addEventListener("click", function () {
      var sessao = FORCA.filter(function (s) { return s.id === b.dataset.forca; })[0];
      state.forcaFeitos[sessao.id + "-" + Date.now()] = true; save();
      abrirRegistroPrefill({ tipo: "forca", titulo: sessao.titulo, minutos: 12 });
    });
  });
}

/* ---------- GUIA ---------- */
function renderGuia(el) {
  el.innerHTML =
  '<div class="card"><h2>Guia rápido do corredor iniciante</h2>' +
  "<h3>Ritmo de conversa</h3><p>Se você não consegue falar uma frase curta durante o trote, está rápido demais. Diminua até conseguir. Nas 8 semanas, velocidade não é a meta — constância é.</p>" +
  "<h3>Passada curta e postura</h3><p>Passos curtos e rápidos, ombros soltos, olhar para frente, braços balançando ao lado do corpo. Não tente 'pisar bonito': pise do jeito confortável.</p>" +
  "<h3>Respiração</h3><p>Respire pelo nariz e pela boca, sem prender o ar. Ofegar um pouco no fim do bloco é normal; não conseguir falar nada, não.</p>" +
  "<h3>Hidratação e calor</h3><p>Beba água antes e depois. Em dias quentes, treine cedo ou no fim da tarde, reduza o ritmo e leve garrafa em treinos acima de 40 minutos. Tontura ou enjoo: pare, sente-se à sombra e hidrate-se.</p>" +
  "<h3>Tênis sem gastar muito</h3><p>Um tênis confortável, com um dedo de folga na frente e solado ainda com amortecimento, basta para começar. Troque quando o solado estiver gasto ou o pé começar a doer sempre no mesmo lugar.</p></div>" +
  '<div class="card"><h2>Desconforto normal × dor que pede pausa</h2><table><tr><th>Normal</th><th>Pare e observe</th></tr>' +
  "<tr><td>Cansaço muscular geral, respiração acelerada que normaliza em minutos, leve rigidez no dia seguinte.</td><td>Dor aguda ou localizada (joelho, canela, tendão), dor que piora durante o treino, inchaço, dor que muda seu jeito de andar.</td></tr></table>" +
  '<div class="alerta vermelho"><strong>Procure atendimento imediato</strong> em caso de dor no peito, falta de ar intensa, tontura, palpitação ou desmaio. Dor repetida por mais de uma semana pede avaliação de profissional de saúde.</div>' +
  "<p>O app usa sua dor registrada para sugerir repetir a semana ou aliviar o próximo treino — mas quem decide é você, com orientação profissional quando necessário.</p></div>" +
  '<div class="card"><h2>Semana do desafio (semana 8)</h2><ul>' +
  "<li>Durma bem nas duas noites anteriores e não teste velocidade.</li>" +
  "<li>Coma o que você já conhece, 1–2 horas antes; nada de inventar comida nova no dia.</li>" +
  "<li>Comece mais devagar do que acha que precisa: os primeiros 10 minutos decidem o resto.</li>" +
  "<li>Caminhar no meio é permitido e previsto. Completar importa mais que o relógio.</li>" +
  "<li>Ao terminar, caminhe 5 minutos, hidrate-se e registre o desafio na aba Registro.</li></ul></div>" +
  '<div class="card"><h2>Depois dos 5km: manutenção de 4 semanas</h2><table><tr><th>Semana</th><th>Plano</th></tr>' +
  POS.map(function (p) { return "<tr><td><strong>" + p.semana + "</strong></td><td>" + esc(p.plano) + "</td></tr>"; }).join("") +
  "</table><p>Depois disso, escolha a próxima meta: 5km sem caminhar, 10km, ou manter 3 treinos por semana pelo resto do ano. O registro e os gráficos continuam valendo.</p></div>" +
  '<div class="card"><h2>Usando o app, tela por tela</h2><ul>' +
  "<li><strong>Hoje:</strong> diagnóstico, treino do dia, alternativas (esteira, 20 min, dia ruim) e ajuste da semana.</li>" +
  "<li><strong>Plano 8 semanas:</strong> os 24 treinos, com treino guiado ou marcação manual.</li>" +
  "<li><strong>Registro:</strong> histórico completo — distância, tempo, trote contínuo, esforço, dor e sensação de cada treino. Dá para editar, excluir, filtrar e exportar.</li>" +
  "<li><strong>Gráficos:</strong> seu desenvolvimento em linhas e barras, mais o teste de 12 minutos.</li>" +
  "<li><strong>Força:</strong> 2 sessões curtas por semana, sem equipamento.</li>" +
  "<li><strong>Guia:</strong> esta página.</li></ul>" +
  "<p class=\"muted\">Tudo fica salvo neste aparelho. Trocar de celular sem exportar os registros apaga o histórico — use Exportar na aba Registro de vez em quando.</p></div>";
}

/* ---------- TREINO GUIADO ---------- */
var guiado = null, timerId = null, audioCtx = null, wakeLock = null;
var ROTULOS = { aquecimento: "Aquecimento — caminhada", trote: "Trote leve", caminhada: "Caminhada", mobilidade: "Mobilidade" };
function apitar(freq, dur) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.25, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([200, 80, 200]);
}
function iniciarGuiado(cfg) {
  guiado = { cfg: cfg, bloco: 0, restante: Math.round(cfg.blocos[0][1] * 60), pausado: false, decorrido: 0, inicio: Date.now() };
  document.getElementById("guiado").hidden = false;
  document.getElementById("g-treino").textContent = cfg.titulo;
  document.getElementById("g-pausar").textContent = "Pausar";
  apitar(660, 0.35);
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wakeLock = w; }).catch(function () {});
  desenharGuiado();
  clearInterval(timerId);
  timerId = setInterval(tickGuiado, 1000);
}
function desenharGuiado() {
  if (!guiado) return;
  var blocos = guiado.cfg.blocos, atual = blocos[guiado.bloco];
  document.getElementById("g-tipo").textContent = ROTULOS[atual[0]] || atual[0];
  var m = Math.floor(guiado.restante / 60), s = guiado.restante % 60;
  document.getElementById("g-relogio").textContent = m + ":" + String(s).padStart(2, "0");
  var prox = blocos[guiado.bloco + 1];
  document.getElementById("g-proximo").textContent = prox ? "Depois: " + (ROTULOS[prox[0]] || prox[0]) + " por " + fmtNum(prox[1], prox[1] % 1 ? 1 : 0) + " min" : "Último bloco — você está quase lá.";
  var totalSeg = blocos.reduce(function (a, b) { return a + b[1] * 60; }, 0);
  document.getElementById("g-barra").style.width = Math.min(100, guiado.decorrido / totalSeg * 100) + "%";
  document.getElementById("g-bloco").textContent = "Bloco " + (guiado.bloco + 1) + " de " + blocos.length + " · total ≈ " + fmtNum(totalSeg / 60, 0) + " min";
}
function tickGuiado() {
  if (!guiado || guiado.pausado) return;
  guiado.restante--; guiado.decorrido++;
  if (guiado.restante === 3 || guiado.restante === 2 || guiado.restante === 1) apitar(520, 0.12);
  if (guiado.restante <= 0) {
    guiado.bloco++;
    if (guiado.bloco >= guiado.cfg.blocos.length) { finalizarGuiado(true); return; }
    guiado.restante = Math.round(guiado.cfg.blocos[guiado.bloco][1] * 60);
    apitar(guiado.cfg.blocos[guiado.bloco][0] === "trote" ? 880 : 440, 0.45);
  }
  desenharGuiado();
}
function finalizarGuiado(completo) {
  clearInterval(timerId);
  if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
  document.getElementById("guiado").hidden = true;
  if (!guiado) return;
  var cfg = guiado.cfg;
  var minutos = Math.max(1, Math.round(guiado.decorrido / 60));
  guiado = null;
  if (completo) apitar(990, 0.6);
  abrirRegistroPrefill({
    tipo: cfg.tipo || "treino", titulo: cfg.titulo, minutos: minutos,
    troteContinuo: maiorBlocoTrote(cfg.blocos), semana: cfg.semana, idTreino: cfg.id,
    notaAlt: (cfg.notaAlt ? cfg.notaAlt + " " : "") + (completo ? "Treino guiado concluído." : "Treino guiado encerrado antes do fim — presença conta.")
  });
}
document.getElementById("g-pausar").addEventListener("click", function () {
  if (!guiado) return;
  guiado.pausado = !guiado.pausado;
  this.textContent = guiado.pausado ? "Continuar" : "Pausar";
});
document.getElementById("g-pular").addEventListener("click", function () {
  if (!guiado) return;
  // pula para o próximo bloco de caminhada/mobilidade, sem culpa
  var blocos = guiado.cfg.blocos;
  for (var i = guiado.bloco + 1; i < blocos.length; i++) {
    if (blocos[i][0] === "caminhada" || blocos[i][0] === "mobilidade") {
      guiado.bloco = i; guiado.restante = Math.round(blocos[i][1] * 60);
      apitar(440, 0.4); desenharGuiado(); return;
    }
  }
  finalizarGuiado(false);
});
document.getElementById("g-encerrar").addEventListener("click", function () { finalizarGuiado(false); });

/* ---------- render geral ---------- */
function render() {
  renderTopo();
  renderHoje(document.getElementById("aba-hoje"));
  renderPlano(document.getElementById("aba-plano"));
  renderRegistro(document.getElementById("aba-registro"));
  renderGraficos(document.getElementById("aba-graficos"));
  renderForca(document.getElementById("aba-forca"));
  renderGuia(document.getElementById("aba-guia"));
}
render();
})();
