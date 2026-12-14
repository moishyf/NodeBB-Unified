// ==UserScript==
// @name         מתמחים טופ | מעקב פיתוח
// @namespace    prozi.mitmachim.roadmap
// @version      1.1.2
// @homepageURL  https://github.com/moishyf/NodeBB-Unified/tree/main/Mitmachim-Roadmap
// @downloadURL  https://raw.githubusercontent.com/moishyf/NodeBB-Unified/main/Mitmachim-Roadmap/Mitmachim-Roadmap.user.js
// @updateURL    https://raw.githubusercontent.com/moishyf/NodeBB-Unified/main/Mitmachim-Roadmap/Mitmachim-Roadmap.user.js
// @description  טבלת שיפורים ותקלות עם עורך חזותי וסינון לפי מצב
// @match        https://mitmachim.top/*
// @match        https://www.mitmachim.top/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

(() => {
'use strict';
const fields = ['שיפור או תקלה','מצב','גרסה','אחראי','צפי','מקור'];
const states = ['💡 הוצע','📌 מתוכנן','🔧 בעבודה','🧪 בבדיקה','✅ הושלם','⏸️ בהמתנה','✖️ נדחה'];
const marks = ['◇','□','◐','◎','✓','Ⅱ','×'];
const minimal = states.map((s,i)=>marks[i]+s.slice(s.indexOf(' ')));
const styleKey = 'mtr.icons.v1';
const colors = ['#7252b5','#2268b3','#ac5700','#087580','#12805b','#656e80','#b04049'];
const empty = () => ['',states[0],'','','',''];
const node = (tag, text='', cls='') => {
  const el=document.createElement(tag);
  if(text) el.textContent=text;
  if(cls) el.className=cls;
  return el;
};
function button(label,act,cls=''){
  const b=node('button',label,cls);
  b.type='button';
  b.onclick=e=>{e.preventDefault();e.stopPropagation();act()};
  return b;
}
function link(value){
  let v=value.trim();
  if(/^\d+$/.test(v)) v='https://mitmachim.top/post/'+v;
  if(!/^https?:\/\//i.test(v)) return '';
  try{
    const u=new URL(v);
    if(u.username||u.password) return '';
    return u.href.replace(/[()|\[\]\\]/g,c=>encodeURIComponent(c).replace('(','%28').replace(')','%29'));
  }catch{return ''}
}
const encode = s=>s.trim().replace(/[&|<>*_`\[\]~\\@]/g,c=>'&#'+c.charCodeAt(0)+';');
const decode = s=>s.replace(/&#(\d{1,5});/g,(_,code)=>String.fromCharCode(+code));
function markdown(rows,cols){
  const line=values=>'| '+values.join(' | ')+' |';
  return [line(cols.map(i=>fields[i])),line(cols.map(()=>'---:')),
    ...rows.map(r=>line(cols.map(i=>i===5&&r[i].trim()?'[תגובה]('+link(r[i])+')':encode(r[i]))))].join('\n');
}
function findTables(text){
  const lines=text.split('\n'), list=[];
  let pos=0,fence='';
  const split=s=>s.trim().slice(1,-1).split('|').map(x=>x.trim());
  for(let j=0;j<lines.length;j++){
    const l=lines[j], start=pos;
    pos+=l.length+1;
    const f=l.match(/^ {0,3}(`{3,}|~{3,})/);
    if(f){if(!fence) fence=f[1];else if(f[1].startsWith(fence)&&!l.trim().slice(f[1].length)) fence='';continue}
    if(fence||!/^ {0,3}\|\s*שיפור או תקלה\s*\|\s*מצב\s*\|/.test(l)) continue;
    const cols=split(l).map(x=>fields.indexOf(x));
    const sep=split(lines[j+1]||'');
    let error=!l.trim().endsWith('|')||cols.some((v,k)=>v<0||(k&&v<=cols[k-1]))||sep.length!==cols.length||sep.some(x=>!/^:?-{3,}:?$/.test(x));
    const rows=[];
    let end=start+l.length+1+(lines[j+1]||'').length;
    for(let k=j+2;k<lines.length&&lines[k].trim();k++){
      const s=lines[k], values=split(s), row=empty();
      if(!/^\s*\|.*\|\s*$/.test(s)||values.length!==cols.length){error=true;break}
      cols.forEach((i,n)=>{
        const val=values[n];
        if(i===5&&val){
          const m=val.match(/^\[תגובה\]\((.+)\)$/);
          if(!m||!link(m[1])) error=true;
          else row[i]=m[1];
        }else row[i]=decode(val);
      });
      const index=minimal.indexOf(row[1]);
      if(index>=0) row[1]=states[index];
      else if(!states.includes(row[1])) error=true;
      rows.push(row);
      end+=s.length+1;
    }
    list.push({start,end,rows,cols,error,emoji:states.includes(split(lines[j+2]||'')[1])});
  }
  return list;
}
const css=`
.mtr-launch{display:inline-flex!important;align-items:center;gap:5px;color:inherit;background:transparent;font:inherit;font-size:14px;border:none;border-radius:5px;cursor:pointer;padding:5px 8px;white-space:nowrap}
.mtr-launch:hover,.mtr-launch:focus-visible{background:#13877820;color:#128476}
.mtr-read{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0 6px;direction:rtl;font-size:14px}
.mtr-read select,.mtr-read input{font:inherit;max-width:155px;color:inherit;background:transparent;border:1px solid #8997ab80;border-radius:6px;padding:4px 8px}
.mtr-read option{color:CanvasText;background:Canvas}
.mtr-table th,.mtr-table td{text-align:right!important;vertical-align:middle!important}
.mtr-table tr[hidden]{display:none!important}
.mtr-table td:nth-child(2){white-space:nowrap;color:var(--tone);font-weight:600;background:color-mix(in srgb,var(--tone) 9%,transparent)}
@media(prefers-color-scheme:dark){.mtr-table td:nth-child(2){color:color-mix(in srgb,var(--tone) 50%,white)}}
`;
// Both installations share the DOM even in separate userscript sandboxes.
// Standalone 1.1.0 has no marker but installs its stylesheet before scanning.
const page = document.documentElement;
const previewSelector='[component="post/parent/content"]';
function protectSearch(query){
  query.autocomplete='off';
  query.setAttribute('data-1p-ignore','true');
  query.setAttribute('data-lpignore','true');
  let typed='';
  function restore(){
    if(query.value===typed) return;
    query.value=typed;
    query.oninput?.();
  }
  query.addEventListener('input',()=>{
    if(document.activeElement===query && !query.matches(':autofill')) typed=query.value;
    else query.value=typed;
  },true);
  query.addEventListener('focus',restore);
  query.addEventListener('change',restore);
  if(query.value) restore();
}

// Older standalone versions can win the startup race and own all table controls.
function guardLegacyBars(){
  const selector='.mtr-read > input[type="search"]';
  function guard(query){
    const bar=query.parentElement;
    if(bar.closest(previewSelector)){
      const table=bar.nextElementSibling;
      if(table?.matches('table.mtr-table')){
        for(const row of table.querySelectorAll('tbody tr')) row.hidden=false;
        bar.remove();
      }
    }else if(!query.hasAttribute('autocomplete')) protectSearch(query);
  }
  document.querySelectorAll(selector).forEach(guard);
  new MutationObserver(records=>{
    for(const record of records) for(const n of record.addedNodes){
      if(n.nodeType!==1 || !n.isConnected) continue;
      if(n.matches(selector)) guard(n);
      else n.querySelectorAll(selector).forEach(guard);
    }
  }).observe(document.body,{childList:true,subtree:true});
}
if(page.hasAttribute('data-mtr-search-guard')) return;
page.setAttribute('data-mtr-search-guard','1');
if (page.hasAttribute('data-mtr-active') || Array.from(document.head.querySelectorAll('style')).some(
  style => style.textContent.includes('.mtr-launch') && style.textContent.includes('.mtr-read')
)){
  guardLegacyBars();
  return;
}
page.setAttribute('data-mtr-active', '1');
document.head.append(node('style',css));
const editorCSS=`
*{box-sizing:border-box}
dialog{--paper:#fff;--ink:#20364c;--soft:#f3f6f9;--line:#dae3ea;--muted:#556b7d;--accent:#087567;
color:var(--ink);background:var(--paper);font:15px/1.5 Arial,sans-serif;border:0;border-radius:17px;width:min(1080px,96vw);max-width:none;max-height:92dvh;padding:0;box-shadow:0 24px 95px #06193445;direction:rtl;text-align:right}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:#10233985;backdrop-filter:blur(3px)}
header,footer,nav,section,.actions,.bar{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
header,footer{padding:16px 22px;justify-content:space-between}
header{border-bottom:1px solid var(--line)}
footer{border-top:1px solid var(--line)}
h2{margin:0;font-size:22px;letter-spacing:-.5px}
small{color:var(--muted);font-size:14px}
main{overflow:auto;padding:16px 22px;min-height:100px}
nav{margin-bottom:16px}
input,select,button{color:inherit;font:inherit;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:8px;min-width:0}
input:not([type=checkbox]),select{width:100%}
button,label{cursor:pointer}
button:hover{background:var(--soft);border-color:var(--accent)}
button:disabled{opacity:.35;cursor:default}
button:focus-visible,input:focus,select:focus{outline:2px solid var(--accent);outline-offset:1px}
.primary,.primary:hover{background:var(--accent);color:white;border-color:transparent;padding:9px 20px;font-weight:bold}
label{display:flex;align-items:center;gap:4px}
input[type=checkbox]{accent-color:var(--accent);width:16px;height:16px}
section{padding:12px 0;border-top:1px solid var(--line);align-items:end}
section label{display:grid;flex:1 1 85px;font-size:13px;color:var(--muted);min-width:0}
section label:first-child{flex:3 1 205px}
section label:nth-child(2){flex:1 1 139px}
section input,section select{color:var(--ink);font-size:15px;height:39px}
section select{background:color-mix(in srgb,var(--tone) 9%,var(--paper));border-color:color-mix(in srgb,var(--tone) 42%,var(--line))}
.actions{gap:4px}
.actions button{padding:6px;width:33px;height:39px}
.actions button:last-child,.error{color:#ce4953}
.bar{padding:11px 0;justify-content:space-between}
figure{margin:10px 0;overflow:auto;border:1px solid var(--line);border-radius:10px}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{padding:9px 12px;text-align:right;overflow-wrap:anywhere;min-width:78px}
th{background:var(--soft);color:var(--muted)}
td{border-top:1px solid var(--line)}
td:nth-child(2){white-space:nowrap}
a{color:var(--accent)}
progress{accent-color:var(--accent);height:10px;width:115px}
@media(max-width:640px){header,footer,main{padding:11px}section label:first-child{flex-basis:100%}section{gap:6px}h2{font-size:19px}header small{display:none}footer button{padding:6px!important}nav{gap:5px}}
@media(prefers-color-scheme:dark){dialog{color-scheme:dark;--paper:#1b2632;--ink:#e4edf6;--soft:#263645;--line:#405167;--muted:#becbd8;--accent:#148778}a{color:#62dfcc}}
`;
function openEditor(area){
  const original=area.value, cursor=area.selectionStart;
  const tables=findTables(original);
  const current=tables.find(t=>cursor>=t.start&&cursor<=t.end);
  if(tables.length>1&&!current) return alert('יש כמה טבלאות. מקמו את הסמן בתוך הטבלה לעריכה ולחצו שוב.');
  const found=current||tables[0];
  if(found?.error) return alert('מבנה הטבלה או אחד המצבים השתנו. כדי למנוע אובדן מידע, יש לתקן את הטבלה ידנית לפני העריכה.');
  const rows=found?.rows.length?found.rows:[empty()];
  const visible=new Set(found?.cols||[0,1,2]);
  const cols=()=>fields.map((_,i)=>i).filter(i=>visible.has(i));
  const host=node('div'),root=host.attachShadow({mode:'open'}),d=node('dialog');
  document.body.append(host);
  root.append(node('style',editorCSS),d);
  d.setAttribute('aria-label','מעקב פיתוח');
  const head=node('header'), title=node('div'),main=node('main'),nav=node('nav'),body=node('div'),bar=node('div','','bar'),preview=node('figure'),foot=node('footer'),msg=node('small'),summary=node('div','','bar');
  title.append(node('h2','מעקב פיתוח'),node('small','שיפורים ותקלות בפוסט אחד · הפרסום דרך הפורום'));
  const styleLabel=node('label','סמלי מצב'), icons=node('select');
  icons.append(node('option','מינימליסטיים'),node('option','אימוג׳ים'));
  icons.style.width='auto';
  let preferred=false;
  try{preferred=localStorage.getItem(styleKey)==='emoji'}catch{}
  icons.selectedIndex=Number(found?.emoji??preferred);
  const display=s=>icons.selectedIndex?s:minimal[states.indexOf(s)];
  icons.onchange=()=>render();
  styleLabel.append(icons);nav.append(styleLabel);
  const initial=JSON.stringify([rows,cols(),icons.selectedIndex]);
  function cancel(){
    if(initial===JSON.stringify([rows,cols(),icons.selectedIndex])||confirm('לסגור ולוותר על השינויים בטבלה?')) d.close();
  }
  head.append(title,button('סגירה ×',cancel));
  d.oncancel=e=>{e.preventDefault();cancel()};
  d.onclose=()=>host.remove();
  nav.append(node('strong','עמודות נוספות'));
  for(let i=2;i<fields.length;i++){
    const label=node('label'),box=node('input');
    box.type='checkbox';box.checked=visible.has(i);
    box.onchange=()=>{
      if(!box.checked&&rows.some(r=>r[i].trim())&&!confirm('הסרת העמודה תמחק את תוכנה מהפוסט בעת העדכון. להמשיך?')){box.checked=true;return}
      if(box.checked) visible.add(i);else visible.delete(i);
      render();
    };
    label.append(box,fields[i]);nav.append(label);
  }
  function update(){
    msg.textContent='';
    const table=node('table'),headers=table.createTHead().insertRow();
    for(const i of cols()) headers.append(node('th',fields[i]));
    const tbody=table.createTBody();
    for(const r of rows){
      const tr=tbody.insertRow();
      for(const i of cols()){
        const td=tr.insertCell();
        if(i===5&&link(r[i])){
          const a=node('a','תגובה ↗');a.href=link(r[i]);a.target='_blank';a.rel='noopener noreferrer';td.append(a);
        }else td.textContent=i===1?display(r[i]):r[i].trim()||'—';
      }
    }
    const progress=node('progress'),done=rows.filter(r=>r[1]===states[4]).length;
    progress.max=rows.length;progress.value=done;
    progress.setAttribute('aria-label','התקדמות');
    summary.replaceChildren(node('strong','תצוגה מקדימה'),node('small',done+' מתוך '+rows.length+' הושלמו'),progress);
    preview.replaceChildren(table);
  }
  let removed;
  const undo=button('ביטול מחיקה',()=>{
    if(removed.only&&rows.length===1&&JSON.stringify(rows[0])===JSON.stringify(empty())) rows.pop();
    rows.splice(removed.k,0,removed.r);removed=null;render();
  });
  function render(){
    body.replaceChildren();undo.hidden=!removed;
    rows.forEach((r,k)=>{
      const line=node('section');
      for(const i of cols()){
        const label=node('label',fields[i]),input=node(i===1?'select':'input');
        if(i===1) for(const s of states) input.append(new Option(display(s),s));
        input.value=r[i];
        if(i!==1){
          input.placeholder=['למשל, ייצוא לאקסל','','1.2.0','שם','שבוע הבא','קישור או מס׳ פוסט'][i];
          input.dir=i===2?'ltr':'auto';
        }
        const paint=()=>input.style.setProperty('--tone',colors[states.indexOf(r[1])]);
        if(i===1) paint();
        input.oninput=()=>{r[i]=input.value;if(i===1)paint();update()};
        label.append(input);line.append(label);
      }
      const actions=node('div','','actions');
      for(const [symbol,delta,name] of [['↑',-1,'העלאה'],['↓',1,'הורדה'],['×',0,'מחיקה']]){
        const b=button(symbol,()=>{
          rows.splice(k,1);
          if(delta) rows.splice(k+delta,0,r);
          else {removed={k,r,only:!rows.length};if(!rows.length) rows.push(empty())}
          render();
        });
        b.title=name+' של שורה '+(k+1);b.setAttribute('aria-label',b.title);
        b.disabled=k+delta<0||k+delta>=rows.length;
        actions.append(b);
      }
      line.append(actions);body.append(line);
    });
    update();
  }
  function add(){
    rows.push(empty());render();body.lastChild.querySelector('input').focus();
  }
  bar.append(button('＋ הוספת שורה',add),undo);
  function fail(text,el){msg.className='error';msg.textContent=text;el?.focus()}
  function save(){
    for(const [k,r] of rows.entries()){
      const line=body.children[k];
      if(!r[0].trim()) return fail('חסר תיאור בשורה '+(k+1),line.querySelector('input'));
      if(visible.has(5)&&r[5].trim()&&!link(r[5])) return fail('הזינו קישור מלא או מספר פוסט בשורה '+(k+1),line.querySelector('label:last-of-type input'));
    }
    if(!area.isConnected||area.value!==original) return fail('תוכן הפוסט השתנה. סגרו ופתחו מחדש כדי לשמור על הטקסט הקיים.');
    const start=found?.start??cursor,end=found?.end??cursor;
    const md=markdown(rows.map(r=>r.map((v,i)=>i===1?display(v):v)),cols());
    const left=original.slice(0,start),right=original.slice(end);
    const pad=s=>!s||s.endsWith('\n\n')?'':s.endsWith('\n')?'\n':'\n\n';
    const insert=found?md:pad(left)+md+(right.startsWith('\n\n')?'':right.startsWith('\n')?'\n':'\n\n');
    if(area.maxLength>=0&&left.length+insert.length+right.length>area.maxLength) return fail('הטבלה תחרוג ממגבלת התווים בפוסט.');
    if(!found||icons.selectedIndex!==Number(found.emoji)){
      try{localStorage.setItem(styleKey,icons.selectedIndex?'emoji':'minimal')}catch{}
    }
    d.close();area.focus();area.setSelectionRange(start,end);
    if(!document.execCommand?.('insertText',false,insert)&&area.value===original){
      area.setRangeText(insert,start,end,'end');
      area.dispatchEvent(new Event('input',{bubbles:true}));
    }
    area.dispatchEvent(new Event('change',{bubbles:true}));
  }
  msg.setAttribute('role','status');
  foot.append(msg,button(found?'עדכון הטבלה בפוסט':'הוספה לפוסט',save,'primary'));
  main.append(nav,body,bar,summary,preview);
  d.append(head,main,foot);render();
  d.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing){e.preventDefault();add()}
  };
  d.showModal();body.querySelector('input').focus();
}
function enhance(table){
  if(table.closest(previewSelector)) return;
  const heads=Array.from(table.querySelectorAll('thead th'),e=>e.textContent.trim());
  if(heads[0]!==fields[0]||heads[1]!==fields[1]||!table.tBodies.length) return;
  const rows=Array.from(table.tBodies[0].rows);
  if(!rows.length||rows.some(r=>r.cells.length<2)) return;
  table.classList.add('mtr-table');
  const bar=node('div','','mtr-read'),query=node('input'),filter=node('select'),count=node('span');
  query.type='search';query.placeholder='חיפוש בטבלה';
  query.setAttribute('aria-label',query.placeholder);filter.setAttribute('aria-label','סינון לפי מצב');
  filter.append(node('option','כל המצבים'));
  const status=r=>r.cells[1].textContent.trim();
  for(const s of new Set(rows.map(status))) filter.append(node('option',s));
  rows.forEach(r=>r.cells[1].style.setProperty('--tone',colors[states.findIndex((s,i)=>minimal[i]===status(r)||s.endsWith(status(r)))]||'#63778a'));
  function apply(){
    for(const r of rows) r.hidden=!!((filter.selectedIndex&&status(r)!==filter.value)||!r.textContent.toLowerCase().includes(query.value.trim().toLowerCase()));
    count.textContent=rows.filter(r=>!r.hidden).length+' מתוך '+rows.length;
  }
  protectSearch(query);
  query.oninput=filter.onchange=apply;
  bar.append(node('strong','מעקב פיתוח'),query,filter,count);apply();table.before(bar);
}
function scan(){
  for(const area of document.querySelectorAll('.composer textarea.write, .composer textarea[component="composer/input"], [component="composer"] textarea.write, .composer .write-container textarea, textarea[component="composer/input"]')){
    const wrapper=area.closest('.composer,[component="composer"]')||area.closest('form');
    if(!wrapper) continue;
    const toolbar=wrapper.querySelector('.formatting-group, .formatting-bar ul, [component="composer/formatting"] ul')||wrapper.querySelector('.formatting-bar,[component="composer/formatting"],.composer-toolbar');
    const parent=toolbar||area.parentElement;
    if(!parent) continue;
    const old=wrapper.querySelector('[data-mtr-button]');
    if(old?.parentElement===parent) continue;
    old?.remove();
    const b=button('מעקב פיתוח',()=>{
      const target=wrapper.querySelector('textarea.write,textarea[component="composer/input"],.write-container textarea');
      if(target) openEditor(target);
    },'mtr-launch');
    b.title='הוספה או עריכה של טבלת שיפורים ותקלות (Alt+Shift+M)';
    b.onmousedown=e=>e.preventDefault();
    const icon=node('i','','fa fa-table');icon.setAttribute('aria-hidden','true');b.prepend(icon);
    const item=parent.matches('ul,ol')?node('li'):b;
    if(item!==b) item.append(b);
    item.dataset.mtrButton='1';
    if(toolbar) toolbar.append(item);else area.before(item);
  }
  document.querySelectorAll('table:not(.mtr-table)').forEach(enhance);
}
document.addEventListener('keydown',e=>{
  const area=e.target;
  if(e.code!=='KeyM'||!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey||e.repeat||
     !(area instanceof HTMLTextAreaElement)||area.readOnly||area.disabled||
     !area.matches('textarea.write,textarea[component="composer/input"],.composer textarea,[component="composer"] textarea')) return;
  if(e.defaultPrevented) return;
  e.preventDefault();
  // A later standalone 1.1.0 listener ignores defaultPrevented.
  e.stopImmediatePropagation();
  openEditor(area);
},true);
let scheduled=false;
new MutationObserver(records=>{
  if(scheduled||!records.some(r=>r.addedNodes.length||Array.from(r.removedNodes).some(n=>n.dataset?.mtrButton))) return;
  scheduled=true;requestAnimationFrame(()=>{scheduled=false;scan()});
}).observe(document.body,{childList:true,subtree:true});
scan();
})();

