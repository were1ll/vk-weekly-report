
import { createClient } from '@supabase/supabase-js';
import './style.css';

const CONFIG_URL = import.meta.env.VITE_SUPABASE_URL || '';
const CONFIG_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const categories = [
  'Принять участие на призыве',
  'Проведение присяги',
  'Отчеты ВА',
  'Отчёты УКМБ',
  'Проведение лекции',
  'Электронные заявки',
  'Принятие общевойскового экзамена',
  'Тренировки',
  'Экскурсии',
  'Мероприятия'
];
const defaults = {
  full_name:'Константин Краснов', role:'Инструктор ВК',
  rank:'Младший Лейтенант', badge:'284-843',
  signature:'werel', mention:'<@&1321249390026817639>'
};
const $ = (s) => document.querySelector(s);
const app = $('#app');
let supabase = null, user = null, profile = {...defaults}, links = [], weekStart = getWeekStart();

function getWeekStart(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return dateKey(x);
}
function dateKey(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function parseDate(s) { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); }
function plusDays(s,n) { const d=parseDate(s); d.setDate(d.getDate()+n); return dateKey(d); }
function fmt(s) { return parseDate(s).toLocaleDateString('ru-RU'); }
function escapeHtml(s='') { return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function authView(message='') {
  app.innerHTML = `<main class="wrap"><section class="panel auth">
    <h1>Отчёты ВК</h1><p class="muted">Вход в личный кабинет или создание аккаунта</p>
    <div class="field"><label>Email</label><input id="email" type="email" autocomplete="email" placeholder="name@example.com"></div>
    <div class="field"><label>Пароль</label><input id="password" type="password" autocomplete="current-password" placeholder="Не менее 6 символов"></div>
    <div class="row"><button class="btn" id="login">Войти</button><button class="btn secondary" id="signup">Создать аккаунт</button></div>
    <p class="status" id="status">${escapeHtml(message)}</p>
    <p class="note">Для каждого аккаунта отчёты и ссылки хранятся отдельно.</p>
  </section></main>`;
  $('#login').onclick=()=>authAction('login'); $('#signup').onclick=()=>authAction('signup');
}
async function authAction(type) {
  const email=$('#email').value.trim(), password=$('#password').value;
  if(!email || password.length<6){$('#status').textContent='Укажи email и пароль минимум из 6 символов.';return;}
  $('#status').textContent='Подключаемся...';
  const result = type==='signup'
    ? await supabase.auth.signUp({email,password})
    : await supabase.auth.signInWithPassword({email,password});
  if(result.error){$('#status').textContent=result.error.message;return;}
  if(type==='signup' && !result.data.session){$('#status').textContent='Аккаунт создан. Проверь почту и подтверди email, затем войди.';return;}
  user=result.data.user; await loadApp();
}
async function loadProfile() {
  let {data,error}=await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle();
  if(error) throw error;
  if(!data){
    const ins=await supabase.from('profiles').insert({id:user.id,...defaults}).select().single();
    if(ins.error) throw ins.error; data=ins.data;
  }
  profile={...defaults,...data};
}
async function loadLinks() {
  const {data,error}=await supabase.from('report_links').select('*').eq('week_start',weekStart).order('created_at');
  if(error) throw error; links=data||[];
}
async function loadApp() {
  try { await loadProfile(); await loadLinks(); render(); }
  catch(e){app.innerHTML=`<main class="wrap"><section class="panel"><h2>Ошибка загрузки</h2><p>${escapeHtml(e.message)}</p><p class="note">Проверь, что SQL-скрипт выполнен полностью и RLS-политики созданы.</p><button class="btn secondary" id="logout">Выйти</button></section></main>`;$('#logout').onclick=logout;}
}
function render() {
  app.innerHTML=`<main class="wrap">
    <header class="top"><div><h1>Отчёты ВК</h1><div class="muted">Личный кабинет · ${escapeHtml(user.email||'')}</div></div><button class="btn secondary" id="logout">Выйти</button></header>
    <section class="panel"><h2>Профиль</h2><div class="grid">
      ${[['full_name','ФИО'],['role','Должность'],['rank','Звание'],['badge','Жетон'],['signature','Подпись'],['mention','Упоминание Discord']].map(([k,l])=>`<div class="field"><label>${l}</label><input data-profile="${k}" value="${escapeHtml(profile[k]||'')}"></div>`).join('')}
    </div><div class="row" style="margin-top:14px"><button class="btn" id="saveProfile">Сохранить профиль</button><span class="note" id="profileStatus"></span></div></section>
    <section class="panel"><h2>Неделя отчёта</h2><div class="row"><button class="btn secondary" id="prevWeek">← Предыдущая</button><strong>${fmt(weekStart)} — ${fmt(plusDays(weekStart,6))}</strong><button class="btn secondary" id="nextWeek">Следующая →</button><button class="btn secondary" id="thisWeek">Текущая</button></div><p class="note">Неделя считается с понедельника по воскресенье. Дата подписи обновляется автоматически.</p></section>
    <section class="panel"><h2>Ссылки по категориям</h2><div class="grid">${categories.map(cat=>{
      const items=links.filter(x=>x.category===cat);
      return `<article class="cat"><h3>${escapeHtml(cat)} <span class="count">(${items.length})</span></h3>
        ${items.map(x=>`<div class="linkrow"><a href="${escapeHtml(x.url)}" target="_blank" rel="noopener">${escapeHtml(x.url)}</a><button class="btn danger" data-delete="${x.id}" aria-label="Удалить">×</button></div>`).join('')}
        <div class="add"><input type="url" placeholder="Вставь ссылку https://..." data-new="${escapeHtml(cat)}"><button class="btn" data-add="${escapeHtml(cat)}">Добавить</button></div>
      </article>`;
    }).join('')}</div></section>
    <section class="panel"><h2>Готовый отчёт</h2><pre id="report"></pre><div class="row"><button class="btn" id="copy">Скопировать отчёт</button><span class="note" id="copyStatus"></span></div></section>
  </main>`;
  $('#logout').onclick=logout;
  $('#saveProfile').onclick=saveProfile;
  $('#prevWeek').onclick=()=>changeWeek(plusDays(weekStart,-7));
  $('#nextWeek').onclick=()=>changeWeek(plusDays(weekStart,7));
  $('#thisWeek').onclick=()=>changeWeek(getWeekStart());
  document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addLink(b.dataset.add));
  document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteLink(b.dataset.delete));
  $('#copy').onclick=copyReport;
  $('#report').textContent=buildReport();
}
async function saveProfile(){
  const next={}; document.querySelectorAll('[data-profile]').forEach(i=>next[i.dataset.profile]=i.value.trim());
  const {error}=await supabase.from('profiles').upsert({id:user.id,...next});
  if(error){$('#profileStatus').textContent=error.message;return;}
  profile={...profile,...next};$('#profileStatus').textContent='Сохранено.';
  $('#report').textContent=buildReport();
}
async function addLink(category){
  const input=document.querySelector(`[data-new="${CSS.escape(category)}"]`);
  const url=input.value.trim();
  try { const parsed=new URL(url); if(!['http:','https:'].includes(parsed.protocol)) throw new Error(); }
  catch { alert('Вставь корректную ссылку, начинающуюся с https:// или http://'); return; }
  const {error}=await supabase.from('report_links').insert({user_id:user.id,category,url,week_start:weekStart});
  if(error){alert(error.message);return;} await loadLinks();render();
}
async function deleteLink(id){
  const {error}=await supabase.from('report_links').delete().eq('id',id);
  if(error){alert(error.message);return;} await loadLinks();render();
}
async function changeWeek(next){weekStart=next;await loadLinks();render();}
function buildReport(){
  const today=dateKey(new Date());
  const lines=[
    `Я, ${profile.full_name}, ${profile.role}, ${profile.rank}, «${profile.badge}»  предоставляю отчёт о проделанной работе за неделю, в период с ${fmt(weekStart)} по ${fmt(plusDays(weekStart,6))}`,
    `На имя ${profile.mention}`,
    '',
    `Принять участие на призыве:(${links.filter(x=>x.category===categories[0]).length})`,
    `Проведение присяги: (${links.filter(x=>x.category===categories[1]).length})`,
    `Отчеты ВА:(${links.filter(x=>x.category===categories[2]).length})`,
    `Отчёты УКМБ:(${links.filter(x=>x.category===categories[3]).length})`,
    `Проведение лекции:(${links.filter(x=>x.category===categories[4]).length})`,
    `Электронные заявки(${links.filter(x=>x.category===categories[5]).length})`,
    `Принятие общевойскового экзамена (${links.filter(x=>x.category===categories[6]).length})`,
    `Тренировки (${links.filter(x=>x.category===categories[7]).length})`,
    `Экскурсии(${links.filter(x=>x.category===categories[8]).length})`,
    `Мероприятия(${links.filter(x=>x.category===categories[9]).length})`,
    '',
    ...categories.flatMap(cat=>{const a=links.filter(x=>x.category===cat);return a.length?[`${cat}:`,...a.map(x=>x.url),'']:[];}),
    `Подпись: ${profile.signature}`,
    `Дата: ${fmt(today)}`
  ];
  return lines.join('\n');
}
async function copyReport(){
  try{await navigator.clipboard.writeText(buildReport());$('#copyStatus').textContent='Скопировано!';}
  catch{$('#copyStatus').textContent='Не удалось скопировать. Выдели текст вручную.';}
}
async function logout(){await supabase.auth.signOut();user=null;authView();}
async function start(){
  if(!CONFIG_URL||!CONFIG_KEY){app.innerHTML=`<main class="wrap"><section class="panel"><h1>Нужно подключить Supabase</h1><p>Создай файл <code>.env</code> в корне проекта и добавь туда Project URL и Publishable key. Инструкция — в README.</p></section></main>`;return;}
  supabase=createClient(CONFIG_URL,CONFIG_KEY);
  const {data}=await supabase.auth.getSession(); user=data.session?.user||null;
  if(user) await loadApp(); else authView();
  supabase.auth.onAuthStateChange((_event,session)=>{if(session?.user && !user){user=session.user;loadApp();}else if(!session){user=null;authView();}});
}
start();
