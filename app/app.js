
const KEY='do-sofa-aos-5km-v1';
let state=JSON.parse(localStorage.getItem(KEY)||'{"feitos":{},"sensacao":"","nota":""}');
const total=window.PLANO.reduce((a,s)=>a+s.treinos.length,0);
const sel=document.getElementById('sel-semana');
window.PLANO.forEach(s=>{const o=document.createElement('option');o.value=s.semana;o.textContent=s.titulo;sel.appendChild(o);});
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function semanaAtual(){for(const s of window.PLANO){if(s.treinos.some((t,i)=>!state.feitos[s.semana+'-'+i]))return s.semana;}return 8;}
function streak(){let n=0;for(const s of window.PLANO){for(let i=0;i<s.treinos.length;i++){if(state.feitos[s.semana+'-'+i])n++;else return n;}}return n;}
function render(){
 const feitos=Object.values(state.feitos).filter(Boolean).length;
 document.getElementById('st-feitos').textContent=feitos;
 document.getElementById('st-streak').textContent=streak();
 document.getElementById('st-semana').textContent=semanaAtual();
 const pct=Math.round(feitos/total*100);
 document.getElementById('bar').style.width=pct+'%';
 document.getElementById('pct').textContent=feitos+' de '+total+' treinos ('+pct+'%)'+(feitos===total?' — 🏅 5KM COMPLETOS! Você saiu do sofá!':'');
 const s=window.PLANO.find(x=>x.semana==sel.value)||window.PLANO[0];
 document.getElementById('sem-titulo').textContent=s.titulo;
 document.getElementById('sem-foco').textContent=s.foco;
 const box=document.getElementById('treinos');box.innerHTML='';
 s.treinos.forEach((t,i)=>{
  const id=s.semana+'-'+i, done=!!state.feitos[id];
  const div=document.createElement('div');div.className='treino'+(done?' done':'');
  div.innerHTML='<h3>'+(done?'✅ ':'')+t.nome+' <span class="min">≈ '+t.min+' min</span></h3><p>'+t.descricao+'</p>';
  const b=document.createElement('button');b.textContent=done?'Feito! (toque para desfazer)':'Marcar como feito';
  if(done)b.className='done-btn';
  b.onclick=()=>{state.feitos[id]=!done;save();render();};
  div.appendChild(b);box.appendChild(div);
 });
}
sel.value=semanaAtual();
sel.onchange=render;
document.getElementById('sensacao').value=state.sensacao||'';
document.getElementById('nota').value=state.nota||'';
document.getElementById('salvar-nota').onclick=()=>{
 state.sensacao=document.getElementById('sensacao').value;
 state.nota=document.getElementById('nota').value;save();
 document.getElementById('nota-salva').textContent='Registro salvo ✓';};
document.getElementById('reiniciar').onclick=()=>{
 if(confirm('Reiniciar o plano e apagar os treinos marcados?')){state={feitos:{},sensacao:'',nota:''};save();sel.value=1;render();}};
render();
