'use strict';
const MAX_BYTES=1024*1024, MAX_ROWS=5000, MAX_ABS=1e12;
function parseCSV(input){
  const text=input.replace(/^\uFEFF/,'');
  const rows=[];let row=[],field='',state='start';
  const pushField=()=>{row.push(field);field='';state='start';};
  const pushRow=()=>{pushField();if(row.some(x=>x!=='')){rows.push(row);if(rows.length>MAX_ROWS+1)throw Error('Maximum 5,000 data rows.');}row=[];};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(state==='quoted'){
      if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else state='closed';}
      else field+=c;
    }else if(c===',')pushField();
    else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();}
    else if(c==='"'&&state==='start')state='quoted';
    else if(c==='"'||state==='closed')throw Error('Invalid CSV quoting.');
    else{field+=c;state='plain';}
  }
  if(state==='quoted')throw Error('Unclosed quoted field.');
  if(row.length||field||state!=='start')pushRow();
  if(!rows.length||rows[0].length!==2||rows[0].map(s=>s.trim().toLowerCase()).join(',')!=='label,value')throw Error('Expected header: label,value.');
  return rows.slice(1).map((fields,i)=>{
    const label=fields[0]?.trim(), raw=fields[1]?.trim();
    if(fields.length!==2||!label||label.length>250||!raw||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(raw))throw Error('Invalid label or decimal value in data row '+(i+1)+'.');
    const value=Number(raw);
    if(!Number.isFinite(value)||Math.abs(value)>MAX_ABS)throw Error('Value out of range in data row '+(i+1)+'.');
    return {label,value};
  });
}
function summarize(rows){
  const groups=new Map();let total=0;
  for(const {label,value} of rows){total+=value;groups.set(label,(groups.get(label)||0)+value);}
  return {count:rows.length,total,average:rows.length?total/rows.length:0,groups:[...groups].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])||a[0].localeCompare(b[0]))};
}
function filtered(rows,search,sort){
  const result=rows.filter(r=>r.label.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  if(sort==='asc')result.sort((a,b)=>a.value-b.value);
  if(sort==='desc')result.sort((a,b)=>b.value-a.value);
  if(sort==='label')result.sort((a,b)=>a.label.localeCompare(b.label));
  return result;
}
function toCSV(rows){
  const safeLabel=s=>'"'+(/^[\s\uFEFF]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';
  return 'label,value\r\n'+rows.map(r=>safeLabel(r.label)+','+r.value).join('\r\n')+'\r\n';
}
const SAMPLE=[{label:'North',value:120},{label:'South',value:85},{label:'East',value:142},{label:'West',value:64},{label:'North',value:40},{label:'East',value:-28}];
function mount(){
  let data=SAMPLE.slice(), importSequence=0, visible=[];
  const el=id=>document.getElementById(id);
  const fmt=new Intl.NumberFormat(undefined,{maximumSignificantDigits:12});
  const format=value=>value!==0&&Math.abs(value)<1e-6?value.toExponential(6):fmt.format(value);
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  function status(text,error=false){el('status').textContent=text;el('status').classList.toggle('error',error);}
  function render(){
    visible=filtered(data,el('search').value,el('sort').value);
    const stats=summarize(visible);
    el('count').textContent=format(stats.count);el('total').textContent=format(stats.total);el('avg').textContent=format(stats.average);el('rows-label').textContent=stats.count+' of '+data.length+' rows';
    const chart=el('chart');chart.replaceChildren();const groups=stats.groups.slice(0,20),max=Math.max(1,...groups.map(g=>Math.abs(g[1])));
    if(!groups.length)chart.append(node('p','empty','No matching data.'));
    for(const [label,value] of groups){const r=node('div','barrow'),track=node('div','track'),bar=node('div','bar'+(value<0?' negative':''));track.setAttribute('aria-hidden','true');const pct=Math.abs(value)/max*50;bar.style.width=pct+'%';bar.style.left=(value<0?50-pct:50)+'%';track.append(bar);r.append(node('span','bar-label',label),track,node('span','barvalue',format(value)));chart.append(r);}
    const body=el('rows'),frag=document.createDocumentFragment();
    for(const r of visible){const tr=node('tr');tr.append(node('td','',r.label),node('td','',format(r.value)));frag.append(tr);}
    body.replaceChildren(frag);el('export').disabled=!visible.length;
  }
  el('search').addEventListener('input',render);el('sort').addEventListener('change',render);
  el('sample').addEventListener('click',()=>{importSequence++;data=SAMPLE.slice();el('search').value='';el('sort').value='original';status('Sample dataset loaded.');render();});
  el('csv').addEventListener('change',async e=>{
    const file=e.target.files[0],sequence=++importSequence;e.target.value='';if(!file)return;
    try{if(file.size>MAX_BYTES)throw Error('Maximum file size is 1 MiB.');const next=parseCSV(await file.text());if(sequence!==importSequence)return;data=next;el('search').value='';el('sort').value='original';status('Imported '+file.name+' ('+data.length+' rows).');render();}
    catch(err){if(sequence===importSequence)status(err.message+' Previous dataset retained.',true);}
  });
  el('export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([toCSV(visible)],{type:'text/csv;charset=utf-8'}));const a=node('a');a.href=url;a.download='filtered-data.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  render();
}
if(typeof module!=='undefined')module.exports={parseCSV,summarize,filtered,toCSV};
if(typeof document!=='undefined')mount();
