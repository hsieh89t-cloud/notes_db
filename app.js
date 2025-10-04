// === 將此處替換為你的 GAS 網址（部署為網頁應用程式後取得） ===
const API = 'https://script.google.com/macros/s/AKfycbxAwxr1Kid4niQ1LELpmlem6Viku7Mi464XbR0FNRcYpNJ9iqsqhBUh9d4imbWXoRt-Zg/exec';

let state = { list:[], current:null, filterPinned:false };

async function load(q=''){
  try{
    const url = `${API}?q=${encodeURIComponent(q)}`;
    const res = await fetch(url);
    const j = await res.json();
    state.list = j.data||[]; 
    renderList();
  }catch(e){
    console.warn('讀取遠端失敗，可能離線：', e);
    // 離線 fallback：保留已快取的清單（若有）
    renderList();
  }
}

function renderList(){
  const box = document.getElementById('notes'); box.innerHTML='';
  let data = state.list;
  if(state.filterPinned) data = data.filter(n=> String(n.pinned)==='true');
  data.forEach(n=>{
    const el = document.createElement('div'); el.className='row';
    el.onclick=()=>openNote(n);
    el.innerHTML = `<div class="title">${escapeHtml(n.title||'(未命名)')}</div>
    <div class="meta">
      <span>${(n.tags||'').split(',').filter(Boolean).slice(0,2).map(t=>`<span class="pill">#${escapeHtml(t.trim())}</span>`).join(' ')||''}</span>
      <span>${fmtTime(n.updatedAt||Date.now())}</span>
    </div>`;
    box.appendChild(el);
  });
}

function openNote(n){
  state.current = n || {id:null, title:'', content:'', tags:'', pinned:false};
  document.getElementById('title').value = state.current.title||'';
  document.getElementById('content').innerHTML = (state.current.content||'').replace(/\n/g,'<br/>');
  document.getElementById('tags').value = state.current.tags||'';
}

document.getElementById('new').onclick = ()=> openNote(null);

document.getElementById('save').onclick = async ()=>{
  const body = {
    id: state.current?.id,
    title: document.getElementById('title').value.trim(),
    content: plainText(document.getElementById('content').innerHTML),
    tags: document.getElementById('tags').value.trim(),
    pinned: !!(state.current && (state.current.pinned==='true' || state.current.pinned===true))
  };
  const isUpdate = !!state.current?.id;
  try{
    const res = await fetch(API, {method:'POST', body: JSON.stringify(isUpdate? {...body,_method:'update'} : body)});
    const j = await res.json();
    if(j.ok){ 
      await load(document.getElementById('q').value||''); 
      if(!isUpdate){ state.current.id = j.id; }
      alert('✅ 已儲存');
    }else{
      alert('⚠️ 儲存失敗：' + (j.msg||''));
    }
  }catch(e){
    alert('⚠️ 目前離線，先幫你保留畫面；上線後請再按一次「儲存」。');
  }
};

document.getElementById('del').onclick = async ()=>{
  if(!state.current?.id) return alert('尚未選擇筆記');
  if(!confirm('確認刪除？此項會進入回收（軟刪除）。')) return;
  try{
    const res = await fetch(API, {method:'POST', body: JSON.stringify({id:state.current.id,_method:'delete'})});
    const j = await res.json();
    if(j.ok){ 
      state.current=null; 
      document.getElementById('title').value=''; 
      document.getElementById('content').innerHTML=''; 
      document.getElementById('tags').value='';
      await load(document.getElementById('q').value||''); 
    }
  }catch(e){
    alert('⚠️ 刪除失敗（可能離線），請稍後再試。');
  }
};

document.getElementById('pin').onclick = async ()=>{
  if(!state.current) return;
  state.current.pinned = !(state.current.pinned==='true' || state.current.pinned===true);
  document.getElementById('save').click();
};

document.getElementById('q').oninput = (e)=> load(e.target.value);
document.getElementById('pinFilter').onclick = ()=>{ state.filterPinned=!state.filterPinned; renderList(); };

function escapeHtml(s){ return (s||'').replace(/[&<>"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }
function plainText(html){ return (html||'').replace(/<br\s*\/?>(?=\n)?/gi,"\n").replace(/<[^>]+>/g,''); }
function fmtTime(t){ try{ return new Date(t).toLocaleString('zh-TW'); }catch(e){ return t; } }

// 啟動
openNote(null);
load();
