const demo = [
  ['Corolla','Toyota','Sedã',2023,28400,134900,'2.0 XEi','Automático'],
  ['Compass','Jeep','SUV',2024,16200,159900,'1.3 Turbo Longitude','Automático'],
  ['Polo','Volkswagen','Hatch',2022,39100,74900,'1.0 MPI','Manual'],
  ['Creta','Hyundai','SUV',2023,30500,118900,'1.0 Turbo Comfort','Automático'],
  ['City','Honda','Sedã',2022,43200,97900,'1.5 EX','Automático'],
  ['Onix','Chevrolet','Hatch',2024,11200,82500,'1.0 LT','Manual']
].map(([model,brand,type,year,km,price,version,gear]) =>
  ({model,brand,type,year,km,price,version,gear}))
demo.forEach((c,i)=>Object.assign(c,{id:c.model, demo:true, consumption:[11,9,13,10,12,13][i]}))
const $ = s => document.querySelector(s)
const modal = $('dialog')
const body = $('dialog div')
const filters = $('main form')
const [search,category,sort,limit] = filters.elements
const money = n => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0})
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const title = c => esc(c.brand+' '+c.model)
const btn = (action,label,id='',cls='secondary') => `<button type="button" class="${cls}" data-do="${action}" data-id="${id}">${label}</button>`
const field = (name,label,value='',min=0,step='any') => `<label>${label}<input required type="number" name="${name}" value="${value}" min="${min}" step="${step}" max="99999999"></label>`
const input = (name,label,attrs='required') => `<label>${label}<input name="${name}" ${attrs}></label>`
const select = (name,label,values)=>`<label>${label}<select name="${name}">${values.map(v=>`<option>${v}</option>`).join('')}</select></label>`
const submit = label=>`<button class="primary">${label}</button>`
let state, cars=[], savedOnly=false, swap=false
const compare = new Set()
const read = key=>JSON.parse(localStorage.getItem(key)||'[]')
const write = (key,value)=>localStorage.setItem(key,JSON.stringify(value))
const key = suffix=>'vec.'+suffix+(state.name?'.'+state.name:'')
const get = id=>cars.find(c=>String(c.id)===String(id))
function show(html){
  body.innerHTML='<aside>'+html+'</aside>'
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
}
async function api(url,data){
  const response=await fetch('/'+url,data?{method:'POST',headers:{'Content-Type':'application/json','X-Vec':'1'},body:JSON.stringify(data)}:{})
  const result=await response.json().catch(()=>null)
  if(!response.ok || !result) throw Error(typeof result?.detail==='string'?result.detail:'Confira os campos e o tamanho da foto.')
  return result
}
async function refresh(){
  state=await api('data')
  cars=[...state.ads.filter(c=>c.state==='ativo').reverse(),...demo]
  for(const id of compare) if(!get(id)) compare.delete(id)
  $('#account').textContent=state.name||'Entrar'
  render()
}
function score(c){
  const annual=c.km/Math.max(1,new Date().getFullYear()-c.year+1)
  return Math.round(50*Math.min(1,c.consumption/15)+50*Math.max(0,1-annual/30000))
}
function picture(c){
  return `<img src="${c.demo?'cars/'+c.model+'.webp':'/photo/'+c.id}" alt="${title(c)}">`
}
function match(c,f){
  return (c.brand+' '+c.model).toLowerCase().includes(f.q) && (!f.type||c.type===f.type) &&
    (!f.price||c.price<=+f.price) && (!f.swap||c.exchange)
}
const criteria=()=>({q:search.value.trim().toLowerCase(),type:category.value,price:limit.value,swap})
function render(){
  const saved=read(key('saved'))
  const hits=cars.filter(c=>!c.demo&&read(key("alerts")).some(f=>match(c,f)))
  $("#notice").innerHTML=hits.length?btn("garage",hits.length+" anúncio(s) nos seus alertas →"):""
  $('#saved').textContent='♡ Favoritos ('+saved.filter(get).length+')'
  $('#saved').setAttribute('aria-pressed',savedOnly)
  $('#swap').setAttribute('aria-pressed',swap)
  $('#compare').textContent='Comparar ('+compare.size+')'
  const results=cars.filter(c=>match(c,criteria())&&(!savedOnly||saved.includes(c.id))).sort((a,b)=>sort.value*(a.price-b.price))
  $('[role=status]').textContent=results.length?results.length+' veículo(s) · '+results.filter(c=>c.demo).length+' de demonstração':'Nenhum resultado. Limpe os filtros ou crie um alerta.'
  $('section').innerHTML=results.map(c=>`<article>
    <button aria-label="Favoritar ${title(c)}" aria-pressed="${saved.includes(c.id)}" data-do="save" data-id="${c.id}">${saved.includes(c.id)?'♥':'♡'}</button>
    ${picture(c)}<aside><h2>${title(c)}</h2><p>${c.year} · ${c.km.toLocaleString('pt-BR')} km · ${c.gear}</p>
    <footer>${money(c.price)} ${btn('details','Detalhes →',c.id,'primary')}</footer>
    <nav><b class="score">VEC Score ${score(c)}</b>${btn('toggle',compare.has(c.id)?'✓ Remover':'+ Comparar',c.id)}</nav>
    <p>${c.demo?'Demonstração · Imagem de IA':(c.verified?'✓ Anúncio revisado':'Sem revisão')+(c.exchange?' · Aceita troca':'')}</p></aside></article>`).join('')
}
filters.oninput=render
filters.onsubmit=e=>e.preventDefault()
filters.onreset=()=>{savedOnly=swap=false;setTimeout(render)}
$('dialog>button').onclick=()=>modal.close()
const method='<details><summary>Como funciona o VEC Score?</summary><p>Até 50 pontos por consumo (15 km/l ou mais) e 50 por baixa rodagem (zero km até 30 mil km anuais, em escala linear, incluindo o ano do modelo). Dados declarados ou simulados. Histórico, sinistros e vistoria não consultados.</p></details>'
function details(c){
  write(key('history'),[c.id,...read(key('history')).filter(id=>id!==c.id)].slice(0,10))
  show(`<h2>${title(c)}</h2>${picture(c)}<h3>${money(c.price)} · VEC Score ${score(c)}/100</h3>
  <p>${c.type} · ${esc(c.version)} · ${c.gear} · ${c.year} · ${c.km} km · ${c.consumption} km/l</p>
  ${method}<nav>${btn('finance','Calcular custo mensal',c.id,'primary')}${btn('toggle',compare.has(c.id)?'Remover da comparação':'Comparar',c.id)}</nav>
  ${c.demo?'<p>Demonstração com imagem de IA e consumo estimado. Sem vendedor.</p>':
  `<p>Anunciante @${c.owner} · ${c.exchange?'Aceita troca':'Somente venda'}</p><a href="https://wa.me/55${c.phone}?text=${encodeURIComponent('Tenho interesse no '+c.brand+' '+c.model)}" target="_blank" rel="noopener">Conversar pelo WhatsApp ↗</a>
  ${state.name===c.owner?'':state.name?`<form id="offer" data-id="${c.id}">${field('amount','Proposta em R$',c.price,1,1)}${c.exchange?input('trade','Veículo na troca (opcional)','maxlength="120"'):''}${submit('Enviar proposta')}</form>`:btn('account','Entre para negociar')}`}`)
}
function installment(price,d){
  const r=d.rate/100
  return Math.max(0,price-d.down)*(r?r/(1-(1+r)**(-d.months)):1/d.months)
}
const financeFields=()=>field('down','Entrada (R$)',20000)+field('rate','Juros mensais (%)',1.6)+field('months','Prazo em meses',48,1,1)+field('distance','Km por mês',1000)+field('gas','Gasolina (R$/l)',6)
function finance(c){
  show(`<h2>Financiamento e custos</h2><p>${title(c)} · Simulação sem tarifas ou IOF. Ajuste as estimativas.</p>
  <form id="calc">${field('price','Preço (R$)',c.price,1)+financeFields()+field('eff','Consumo (km/l)',c.consumption,1)+field('tax','IPVA anual (%)',4)+field('insurance','Seguro anual (R$)',3000)+field('maintenance','Manutenção mensal (R$)',180)+field('loss','Desvalorização anual (%)',8)}
  ${input('reference','FIPE manual (R$)','type="number" min="1" step="any" placeholder="Opcional"')}</form>
  <output></output><a href="https://veiculos.fipe.org.br/" target="_blank" rel="noopener">Consultar tabela FIPE ↗</a>`)
  const form=$('#calc')
  form.oninput=()=>{
    const d=numbers(form)
    const p=installment(d.price,d), fuel=d.distance*d.gas/d.eff
    const cost=fuel+d.tax*d.price/1200+d.insurance/12+d.maintenance
    $('output').innerHTML=!form.checkValidity()||d.down>d.price||d.loss>100?'Confira os valores, a entrada e os percentuais.':
    `<b>Total mensal ${money(p+cost)}</b><br>Parcela ${money(p)} · Combustível ${money(fuel)}<br>IPVA, seguro e manutenção ${money(cost-fuel)}/mês<br>Compra com juros e entrada ${money(d.down+p*d.months)}<br>Valor estimado após 3 anos ${money(d.price*(1-d.loss/100)**3)}${d.reference?'<br>Diferença sobre a FIPE informada '+((d.price/d.reference-1)*100).toFixed(1)+'%':''}`
  }
  form.oninput()
}
const numbers=form=>Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))
function advisor(){
  show(`<h2>Consultor VEC</h2><p>Busca por categoria e orçamento. Reserva 30% da renda para parcela e combustível. Inclua os outros custos no simulador antes de decidir.</p>
  <form id="advisor">${field('income','Renda mensal (R$)',10000,1)+financeFields()+select('type','Preferência',['Todas','Hatch','Sedã','SUV','Picape','Outro'])}${submit('Encontrar veículos')}</form><output></output>`)
}
function recommend(form){
  const d=numbers(form)
  const group=form.elements.type.value
  const list=cars.filter(c=>group==='Todas'||c.type===group).map(c=>({
    c,cost:installment(c.price,d)+d.distance*d.gas/c.consumption
  })).filter(x=>x.cost<=d.income*.3).sort((a,b)=>a.cost-b.cost)
  $('output').innerHTML=list.slice(0,4).map(({c,cost})=>`<p>${title(c)} · ${money(cost)}/mês ${btn('details','Detalhes',c.id)}</p>`).join('')||'Nenhum carro dentro do limite de '+money(d.income*.3)+' por mês.'
}
function comparison(){
  const list=[...compare].map(get)
  if(!list.length) return show('<h2>Comparar veículos</h2><p>Use + Comparar nos cartões para selecionar até quatro carros.</p>')
  const rows=[['Modelo',title],['Preço',c=>money(c.price)],['Ano',c=>c.year],['Rodagem',c=>c.km+' km'],['Câmbio',c=>c.gear],['Consumo',c=>c.consumption+' km/l'],['VEC Score',score],['',c=>btn('finance','Simular',c.id)]]
  show('<h2>Comparação</h2><div class="grid"><table>'+rows.map(([name,value])=>'<tr><th>'+name+'</th>'+list.map(c=>'<td>'+value(c)+'</td>').join('')+'</tr>').join('')+'</table></div>'+method+btn('clear','Limpar seleção'))
}
function account(register=false){
  if(state.name) return garage()
  show(`<h2>${register?'Criar conta':'Entrar'}</h2><form id="auth" data-mode="${register}">
  ${input('name','Usuário','pattern="[A-Za-z0-9_]{3,32}" required placeholder="3 a 32 letras, números ou _"')}
  ${input('password','Senha','type="password" minlength="8" maxlength="128" required placeholder="Mínimo 8 caracteres"')}
  ${submit(register?'Cadastrar':'Entrar')}</form><nav>${btn(register?'account':'register',register?'Já tenho conta':'Criar conta')}</nav>`)
}
function sell(){
  if(!state.name) return account()
  show(`<h2>Anunciar veículo</h2><p>A foto e o WhatsApp ficarão visíveis no anúncio. Evite dados pessoais na imagem.</p>
  <form id="sell">${input('brand','Marca')+input('model','Modelo')+input('version','Versão')+field('year','Ano',2024,1900,1)+field('price','Preço (R$)','',1,1)+field('km','Quilometragem','',0,1)+field('consumption','Consumo (km/l)','',1)+select('gear','Câmbio',['Automático','Manual'])+select('type','Categoria',['SUV','Sedã','Hatch','Picape','Outro'])+select('exchange','Aceita troca?',['Não','Sim'])+input('phone','WhatsApp com DDD','required pattern="[0-9]{10,11}"')+input('photo','Foto até 4 MB','type="file" required accept="image/jpeg,image/png,image/webp"')}
  ${submit('Publicar anúncio')}</form><output></output>`)
  $('#sell').oninput=()=>{
    const f=$('#sell').elements
    const same=cars.filter(c=>c.model.toLowerCase()===f.model.value.trim().toLowerCase()&&c.brand.toLowerCase()===f.brand.value.trim().toLowerCase()&&c.year===+f.year.value&&!c.demo)
    $('output').textContent=same.length?'Preço médio pedido em '+same.length+' anúncios semelhantes no site '+money(same.reduce((s,c)=>s+c.price,0)/same.length):'Sem anúncios equivalentes para sugerir preço.'
  }
}
const actionButton=(a,label,id)=>btn('act-'+a,label,id)
function inventory(c){
  const blocked=c.state==='bloqueado'
  return `<p>${title(c)} · ${money(c.price)} · ${c.state} · @${c.owner}</p><nav>
  ${blocked&&!state.admin?'':actionButton(c.state==='ativo'?'pausado':'ativo',c.state==='ativo'?'Pausar':'Ativar',c.id)}
  ${!blocked&&c.state!=='vendido'?actionButton('vendido','Marcar vendido',c.id):''}
  ${state.admin&&state.name!==c.owner?actionButton('verificar',c.verified?'Remover revisão':'Marcar revisado',c.id)+(blocked?'':actionButton('bloqueado','Bloquear',c.id)):''}</nav>`
}
function negotiation(o){
  const c=state.ads.find(c=>c.id===o.ad)
  return `<p>${c?title(c):'Anúncio indisponível'} · @${o.owner===state.name?o.buyer:o.owner} · ${money(o.amount)} · ${o.status}
  ${o.trade?' · Troca por '+esc(o.trade):''}</p>
  ${o.turn===state.name&&o.status==='aberta'&&get(o.ad)?`<form id="counter-${o.id}" data-id="${o.id}">${field('amount','Novo valor',o.amount,1,1)}${submit('Contraproposta')}</form><nav>${actionButton('aceita','Aceitar',o.id)}${actionButton('recusada','Recusar',o.id)}</nav>`:''}`
}
function garage(){
  const links=list=>list.map(c=>btn('details',title(c),c.id)).join('')||'Nenhum veículo.'
  const alerts=read(key('alerts')).map((f,i)=>`<p>${esc(f.q||'Todas as marcas')} · ${esc(f.type||'Todas as categorias')} · ${f.price?money(+f.price):'Sem limite'} ${f.swap?'· Troca':''} ${btn('remove','Excluir',i)}</p><nav>${links(cars.filter(c=>!c.demo&&match(c,f)))}</nav>`).join('')
  show(`<h2>Minha garagem</h2>${state.name?'@'+state.name+' '+btn('logout','Sair'):btn('account','Entrar ou cadastrar')}
    <h3>Favoritos</h3><nav>${links(read(key('saved')).map(get).filter(Boolean))}</nav>
    <h3>Vistos recentemente</h3><nav>${links(read(key('history')).map(get).filter(Boolean))}</nav>
    <h3>Alertas neste navegador</h3><p>Correspondências de anúncios ativos ao abrir a garagem.</p>${alerts||'Nenhum alerta.'}
    ${state.name?`<hr><h3>Propostas · ${state.offers.length}</h3>${state.offers.map(negotiation).join('')}<hr><h3>${state.admin?'Administração':'Meu estoque'} · ${state.ads.filter(c=>state.admin||c.owner===state.name).length}</h3>${state.ads.filter(c=>state.admin||c.owner===state.name).map(inventory).join('')}${btn('sell','Anunciar veículo')}`:''}`)
}
function toggle(list,id){list.has(id)?list.delete(id):list.add(id)}
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-do]')
  if(!button)return
  const {do:action,id}=button.dataset
  const c=get(id)
  try{
    switch(action){
      case 'save':{
        const saved=new Set(read(key('saved')))
        toggle(saved,c.id)
        write(key('saved'),[...saved])
        break
      }
      case 'saved':savedOnly=!savedOnly;break
      case 'swap':swap=!swap;break
      case 'details':return details(c)
      case 'toggle':
        if(compare.size===4&&!compare.has(c.id))return alert('Selecione até quatro veículos.')
        toggle(compare,c.id)
        modal.close()
        break
      case 'clear':compare.clear();modal.close();break
      case 'finance':return finance(c||cars[0])
      case 'compare':return comparison()
      case 'advisor':return advisor()
      case 'account':if(state.name) await refresh();return account()
      case 'register':return account(true)
      case 'sell':return sell()
      case 'logout':await api('logout',{});modal.close();return await refresh()
      case 'alert':write(key('alerts'),[criteria(),...read(key('alerts'))]);render();return garage()
      case 'remove':write(key('alerts'),read(key('alerts')).filter((_,i)=>i!==+id));render();return garage()
      case 'garage':await refresh();render();return garage()
      default:
        if(action.startsWith('act-')){
          await api('action',{action:action.slice(4),id})
          await refresh()
          garage()
        }
        return
    }
    render()
  }catch(err){alert(err.message)}
})
modal.onsubmit=async e=>{
  e.preventDefault()
  const form=e.target
  const data=Object.fromEntries(new FormData(form))
  if(form.id==='advisor')return recommend(form)
  if(form.id==='calc')return
  e.submitter.disabled=true
  try{
    if(form.id==='auth') await api('auth',{...data,register:form.dataset.mode==='true'})
    else if(form.id==='sell'){
      if(data.photo.size>4000000)throw Error('Selecione uma foto com até 4 MB.')
      const file=data.photo
      data.photo=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.onerror=()=>reject(Error('Falha na leitura da foto.'))
        reader.readAsDataURL(file)
      })
      data.exchange=data.exchange==='Sim'
      await api('ads',data)
      filters.reset()
    }else await api('action',{...data,id:form.dataset.id,action:form.id==='offer'?'oferta':'contraproposta'})
    await refresh()
    if(form.id==='sell')modal.close()
    else garage()
  }catch(err){alert(err.message)}
  finally{e.submitter.disabled=false}
}
refresh().catch(()=>{$('[role=status]').textContent='Falha ao carregar o catálogo. Atualize a página.'})
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&!modal.open) refresh().catch(()=>{})
})
