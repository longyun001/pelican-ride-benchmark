const works=[
 ['gpt','GPT 6.2A','潮汐夜骑'],['kimi','Kim 3.1P','月光海岸线'],
 ['ds','DS 4.1F','鹈鹕夜骑'],['glm','GLM 5.4','夜骑海岸线'],
 ['g4h','G4H','夜海骑行'],['wb1','WorkBuddy 01','未标注 · 夜雾'],
 ['wb2','WorkBuddy 02','未标注 · 海线'],['moon','月湾夜行','Moonlit Ride'],['day','SVG 特别篇','晴日海岸']
];
const $=s=>document.querySelector(s), stage=$('#stage'),params=new URLSearchParams(location.search);
const ids=works.map(w=>w[0]), selected=['a','b'].map((k,i)=>ids.includes(params.get(k))?params.get(k):ids[i]);
if(selected[0]===selected[1])selected[1]=ids.find(id=>id!==selected[0]);
let single=params.get('view')==='solo',target=0;
const link=id=>'rides/'+id+'/'+(id==='day'?'day.svg':'index.html');
const pressed=(sel,v)=>$(sel).setAttribute('aria-pressed',v);
function choose(i,id){
 if(selected[1-i]===id)selected[1-i]=selected[i];
 selected[i]=id;target=single?0:1-i;render();
}
function panel(i){
 const id=selected[i],w=works[ids.indexOf(id)],letter='AB'[i],el=document.createElement('article');
 el.dataset.id=id;
 el.innerHTML='<div class="bar"><b>'+letter+'</b><select aria-label="画面 '+letter+'">'+works.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select><button title="全屏观看">全屏</button><a target="_blank" rel="noopener" href="'+link(id)+'">原版 ↗</a></div><div class="screen"></div>';
 const input=el.querySelector('select'),box=el.querySelector('.screen');
 input.value=id;input.onchange=()=>choose(i,input.value);
 box.style.backgroundImage='url(previews/'+id+'.jpg)';
 el.querySelector('button').onclick=async()=>{try{await box.requestFullscreen()}catch{window.open(link(id),'_blank','noopener')}};
 const media=document.createElement(id==='day'?'img':'iframe');
 media.title=w[1]+' · '+w[2];media.src=link(id);media.allowFullscreen=true;
 media.onload=()=>box.style.backgroundImage='none';box.append(media);
 return el;
}
const observer=new ResizeObserver(entries=>entries.forEach(({target:box,contentRect:r})=>{
 const f=box.querySelector('iframe');if(!f||!r.width)return;
 const scale=Math.min(1,r.width/800);f.style.width=r.width/scale+'px';f.style.height=r.height/scale+'px';f.style.transform='scale('+scale+')';
}));
function render(force=false){
 document.body.classList.toggle('single',single);
 pressed('#solo',single);pressed('#pair',!single);pressed('#left',!target);pressed('#right',!!target);
 const count=single?1:2;
 $('#moon-note').hidden=!selected.slice(0,count).includes('moon');
 for(let i=0;i<2;i++){
 const old=stage.children[i];
 if(old&&(force||old.dataset.id!==selected[i]||i>=count)){observer.unobserve(old.querySelector('.screen'));if(i>=count)old.remove();else old.replaceWith(panel(i))}
 if(i<count){if(!stage.children[i])stage.append(panel(i));observer.observe(stage.children[i].querySelector('.screen'))}
 }
 document.querySelectorAll('.tile').forEach((t,i)=>{
 const pos=selected.slice(0,count).indexOf(ids[i]);t.classList.toggle('on',pos>=0);t.style.setProperty('--accent',pos===1?'var(--blue)':'var(--lime)');
 t.querySelector('b').textContent='AB'[pos]||'';t.querySelector('b').hidden=pos<0;
 });
 history.replaceState(null,'','?a='+selected[0]+'&b='+selected[1]+(single?'&view=solo':''));
}
works.forEach(([id,name,title])=>{
 const t=document.createElement('button');t.className='tile';t.innerHTML='<img alt="" src="previews/'+id+'.jpg"><b class="tag"></b>'+name+'<em>'+title+'</em>';
 t.onclick=()=>choose(target,id);$('#list').append(t);
});
$('#pair').onclick=()=>{single=false;render()};$('#solo').onclick=()=>{single=true;target=0;render()};
$('#left').onclick=()=>{target=0;render()};$('#right').onclick=()=>{target=1;render()};
$('#restart').onclick=()=>render(true);$('#about').onclick=()=>$('dialog').showModal();
$('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(location.href);b.textContent='链接已复制 ✓';setTimeout(()=>b.textContent='复制当前组合链接 ↗',1800)}catch{prompt('复制此链接',location.href)}};
render();
