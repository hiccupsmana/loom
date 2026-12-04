const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const today = new Date();
$('#todayLabel').textContent = today.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const views = ['home','chat','planner','toolkit'];
function showView(name){
  views.forEach(v=>$('#view-'+v).classList.toggle('active',v===name));
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  $('#crumb').textContent={home:'Overview',chat:'Talk it out',planner:'Study planner',toolkit:'Calm toolkit'}[name];
  $('#sidebar').classList.remove('open'); window.scrollTo({top:0,behavior:'smooth'});
}
$$('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));
$('#menuBtn').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
document.addEventListener('click',e=>{if(window.innerWidth<=760&&!e.target.closest('#sidebar')&&!e.target.closest('#menuBtn'))$('#sidebar').classList.remove('open')});

let toastTimer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2300)}
// Mood check-in: only stored locally in this browser.
const moodCards=$$('.mood-card');
moodCards.forEach(card=>card.addEventListener('click',()=>{
  moodCards.forEach(c=>c.classList.remove('selected'));card.classList.add('selected');
  const logs=JSON.parse(localStorage.getItem('bloomMoods')||'[]');
  logs.push({mood:card.dataset.mood,date:new Date().toISOString()});
  localStorage.setItem('bloomMoods',JSON.stringify(logs.slice(-30)));
  toast(`Check-in saved: ${card.dataset.mood}. Be kind to yourself 💛`);
}));

// Study planner
let tasks=JSON.parse(localStorage.getItem('bloomTasks')||'[]');
function saveTasks(){localStorage.setItem('bloomTasks',JSON.stringify(tasks));renderTasks()}
function renderTasks(){
  const list=$('#taskList');list.innerHTML='';
  if(!tasks.length){list.innerHTML='<div class="empty-state"><span>🪴</span><b>A fresh page!</b><p>Add one small task to get started.</p></div>'}
  tasks.forEach(task=>{
    const row=document.createElement('div');row.className='task-item'+(task.done?' done':'');
    const check=document.createElement('input');check.type='checkbox';check.className='task-check';check.checked=task.done;check.setAttribute('aria-label','Mark task complete');check.addEventListener('change',()=>{task.done=check.checked;saveTasks()});
    const info=document.createElement('div');info.className='task-info';const title=document.createElement('b');title.textContent=task.name;const meta=document.createElement('small');meta.textContent=task.subject;info.append(title,meta);
    const time=document.createElement('span');time.className='task-time';time.textContent=task.minutes+' min';row.append(check,info,time);list.append(row);
  });
  const done=tasks.filter(t=>t.done).length;
  $('#taskCount').textContent=`${tasks.length} task${tasks.length===1?'':'s'}`;
  $('#remainingText').textContent=tasks.length?`${tasks.length-done} little step${tasks.length-done===1?'':'s'} to go`:"You've got this.";
  $('#taskProgress').textContent=`${done} / ${tasks.length} done`;
  $('#progressFill').style.width=(tasks.length?done/tasks.length*100:0)+'%';
}
$('#taskForm').addEventListener('submit',e=>{
  e.preventDefault();const name=$('#taskName').value.trim();if(!name)return;
  tasks.push({id:Date.now(),name,subject:$('#taskSubject').value,minutes:Number($('#taskTime').value),done:false});
  saveTasks();$('#taskName').value='';toast('A little step added to your list 🌱');
});
$('#clearDone').addEventListener('click',()=>{tasks=tasks.filter(t=>!t.done);saveTasks();toast('Completed tasks cleared.')});
renderTasks();


const CHAT_KEY = 'bloomChats_v1';

let chats = [];
let activeChatId = null;
let chatHistory = [];

function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveChats() {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(chats));
  } catch {
    toast('Unable to save chats in this browser.');
  }
}

function createChat() {
  return {
    id: crypto.randomUUID(),
    title: 'New conversation',
    updatedAt: new Date().toISOString(),
    messages: []
  };
}

function activeChat() {
  return chats.find(c => c.id === activeChatId);
}

function addMessage(role, content) {
  const wrap = document.createElement('div');
  wrap.className = 'message ' + (role === 'user' ? 'user' : 'bot');

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = role === 'user' ? '🌼' : '🌱';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;

  wrap.append(avatar, bubble);
  $('#chatMessages').append(wrap);
  $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
}

function saveCurrentChat() {
  const chat = activeChat();
  if (!chat) return;

  chat.messages = chatHistory;
  chat.updatedAt = new Date().toISOString();

  const first = chatHistory.find(m => m.role === 'user');

  if (first && chat.title === 'New conversation') {
    chat.title = first.content.slice(0, 36);
    if (first.content.length > 36) chat.title += '…';
  }

  saveChats();
  renderHistory();
}

function renderHistory() {
  const list = $('#chatHistoryList');
  if (!list) return;

  list.innerHTML = '';

  [...chats]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .forEach(chat => {
      const item = document.createElement('div');
      item.className = 'bloom-history-item';

      const open = document.createElement('button');
      open.className = 'bloom-history-open';
      open.textContent = chat.title;
      open.addEventListener('click', () => openChat(chat.id));

      const rename = document.createElement('button');
      rename.textContent = '✎';
      rename.title = 'Rename';
      rename.addEventListener('click', () => {
        const name = prompt('Rename conversation:', chat.title);
        if (name && name.trim()) {
          chat.title = name.trim().slice(0, 60);
          saveChats();
          renderHistory();
        }
      });

      const remove = document.createElement('button');
      remove.textContent = '×';
      remove.title = 'Delete';
      remove.addEventListener('click', () => {
        if (!confirm('Delete this conversation?')) return;

        chats = chats.filter(c => c.id !== chat.id);

        if (activeChatId === chat.id) {
          const next = chats[0] || createChat();
          if (!chats.length) chats.push(next);
          activeChatId = next.id;
          chatHistory = [...next.messages];
          renderCurrentChat();
        }

        saveChats();
        renderHistory();
      });

      item.append(open, rename, remove);
      list.append(item);
    });
}

function renderCurrentChat() {
  $('#chatMessages').innerHTML = '';

  if (!chatHistory.length) {
    addMessage(
      'assistant',
      "Hey! I'm glad you're here. What's been taking up space in your mind lately? You can start anywhere. 💛"
    );
    $('#suggestions').style.display = '';
  } else {
    chatHistory.forEach(m => addMessage(m.role, m.content));
    $('#suggestions').style.display = 'none';
  }

  renderHistory();
}

function openChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;

  activeChatId = id;
  chatHistory = [...chat.messages];
  renderCurrentChat();
}

function newChat() {
  const chat = createChat();
  chats.push(chat);
  activeChatId = chat.id;
  chatHistory = [];

  saveChats();
  renderCurrentChat();
  $('#chatInput').focus();
}

function installHistoryUI() {
  const header = $('.chat-header');
  if (!header || $('#chatHistoryPanel')) return;

  const panel = document.createElement('div');
  panel.id = 'chatHistoryPanel';
  panel.innerHTML = `
    <div class="bloom-history-heading">
      <div>
        <b>Your conversations</b>
        <small>Saved on this device</small>
      </div>
      <button id="newBloomChat">＋ New chat</button>
    </div>
    <div id="chatHistoryList"></div>
  `;

  header.insertAdjacentElement('afterend', panel);

  $('#newBloomChat').addEventListener('click', newChat);

  const style = document.createElement('style');
  style.textContent = `
    #chatHistoryPanel {
      padding: 12px;
      background: #faf8ff;
      border-bottom: 1px solid #eee8f7;
    }
    .bloom-history-heading {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:10px;
      margin-bottom:10px;
    }
    .bloom-history-heading b,
    .bloom-history-heading small {
      display:block;
    }
    .bloom-history-heading b { font-size:13px; color:#514765; }
    .bloom-history-heading small { font-size:11px; color:#958ca5; }
    #newBloomChat {
      border:0;
      border-radius:20px;
      padding:8px 13px;
      background:#7865c8;
      color:white;
      cursor:pointer;
      font-weight:700;
    }
    #chatHistoryList {
      display:flex;
      gap:8px;
      overflow-x:auto;
    }
    .bloom-history-item {
      display:flex;
      align-items:center;
      gap:5px;
      padding:5px 8px;
      background:white;
      border:1px solid #eee8f7;
      border-radius:12px;
      flex-shrink:0;
      max-width:230px;
    }
    .bloom-history-open {
      max-width:150px;
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
      border:0;
      background:transparent;
      cursor:pointer;
      color:#5c536c;
    }
    .bloom-history-item button:not(.bloom-history-open) {
      border:0;
      background:transparent;
      cursor:pointer;
      color:#81768f;
    }
    @media(max-width:600px) {
      .bloom-history-item { max-width:190px; }
      .bloom-history-open { max-width:110px; }
    }
  `;
  document.head.append(style);
}

async function sendChat(text) {
  const value = text.trim();
  if (!value) return;

  $('#suggestions').style.display = 'none';

  chatHistory.push({ role: 'user', content: value });
  addMessage('user', value);
  saveCurrentChat();

  const input = $('#chatInput');
  const send = $('.send-btn');

  input.value = '';
  send.disabled = true;

  const loading = document.createElement('div');
  loading.className = 'message bot';
  loading.id = 'typing';
  loading.innerHTML =
    '<div class="msg-avatar">🌱</div><div class="bubble">Thinking of a gentle next step…</div>';

  $('#chatMessages').append(loading);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: chatHistory.slice(-12)
      })
    });

    const data = await res.json();
    $('#typing')?.remove();

    if (!res.ok) throw new Error(data.error || 'Something went wrong.');

    const reply = data.reply ||
      'I’m here with you. Would you like to tell me a little more?';

    chatHistory.push({ role: 'assistant', content: reply });
    addMessage('assistant', reply);
    saveCurrentChat();

  } catch (err) {
    $('#typing')?.remove();
    addMessage('assistant', err.message || 'Please try again.');
  } finally {
    send.disabled = false;
    input.focus();
  }
}

// Initialize chat history
installHistoryUI();

chats = loadChats();

if (chats.length) {
  chats.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  activeChatId = chats[0].id;
  chatHistory = [...chats[0].messages];
} else {
  const first = createChat();
  chats.push(first);
  activeChatId = first.id;
  chatHistory = [];
  saveChats();
}

renderCurrentChat();

$('#chatForm').addEventListener('submit', e => {
  e.preventDefault();
  sendChat($('#chatInput').value);
});

$$('.suggestions button').forEach(button => {
  button.addEventListener('click', () => sendChat(button.textContent));
});


// Brain dump stays only in current session memory; not transmitted to server.
$('#brainDumpBtn').addEventListener('click',()=>$('#dumpDialog').showModal());
$('#saveDump').addEventListener('click',()=>{$('#dumpSaved').textContent=$('#dumpText').value.trim()?'Saved in this session. You can close this window whenever you like.':'Write a few words first, if you want.'});

// Five-minute focus timer
let timerRemaining=300,timerInterval=null;
function updateTimer(){$('#miniTimer').textContent=String(Math.floor(timerRemaining/60)).padStart(2,'0')+':'+String(timerRemaining%60).padStart(2,'0')}
$('#timerBtn').addEventListener('click',()=>{
  if(timerInterval){clearInterval(timerInterval);timerInterval=null;$('#timerBtn').textContent='Resume timer';return}
  if(timerRemaining<=0)timerRemaining=300;
  $('#timerBtn').textContent='Pause timer';
  timerInterval=setInterval(()=>{timerRemaining--;updateTimer();if(timerRemaining<=0){clearInterval(timerInterval);timerInterval=null;$('#timerBtn').textContent='Start again';toast('Five minutes done. Nice work! ✨')}},1000);
});
// ===== BLOOM BREATHING GUIDE =====
(() => {
  const start = document.getElementById('breathStart');
  const stop = document.getElementById('breathStop');
  const circle = document.getElementById('breathCircle');
  const label = document.getElementById('breathLabel');
  const count = document.getElementById('breathCount');

  if (!start || !stop || !circle || !label || !count) return;

  let running = false;
  let elapsed = 0;
  let phaseTimer = null;
  let sessionTimer = null;
  let phase = 'inhale';

  function animate(scale, duration) {
    circle.style.transition = `transform ${duration}s ease-in-out`;
    circle.style.transform = `scale(${scale})`;
  }

  function setPhase(next) {
    phase = next;

    if (phase === 'inhale') {
      label.textContent = 'Breathe in';
      animate(1.2, 4);
    } else {
      label.textContent = 'Breathe out';
      animate(0.88, 6);
    }
  }

  function nextPhase() {
    if (!running) return;

    const duration = phase === 'inhale' ? 4 : 6;

    phaseTimer = setTimeout(() => {
      if (!running) return;
      setPhase(phase === 'inhale' ? 'exhale' : 'inhale');
      nextPhase();
    }, duration * 1000);
  }

  function clearTimers() {
    clearTimeout(phaseTimer);
    clearInterval(sessionTimer);
  }

  function reset() {
    clearTimers();
    running = false;
    elapsed = 0;
    label.textContent = 'Ready?';
    count.textContent = '60 seconds · Go at your own pace';
    start.disabled = false;
    start.innerHTML = 'Start breathing <span>→</span>';
    stop.disabled = true;
    animate(1, 0.35);
  }

  function complete() {
    clearTimers();
    running = false;
    label.textContent = 'Lovely!';
    count.textContent = 'One minute complete · Take a moment';
    start.disabled = false;
    start.innerHTML = 'Start again <span>→</span>';
    stop.disabled = true;
    animate(1, 0.5);
  }

  start.addEventListener('click', () => {
    if (running) return;

    running = true;
    elapsed = 0;
    start.disabled = true;
    start.textContent = 'Breathing…';
    stop.disabled = false;

    setPhase('inhale');
    nextPhase();

    sessionTimer = setInterval(() => {
      elapsed++;
      const remaining = Math.max(0, 60 - elapsed);
      count.textContent = `${remaining} seconds remaining · Keep it comfortable`;

      if (elapsed >= 60) complete();
    }, 1000);
  });

  stop.addEventListener('click', reset);

  reset();
})();
