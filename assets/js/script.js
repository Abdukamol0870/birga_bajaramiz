(function(){
"use strict";

var STORE_KEY = 'birga_uniteam_v7_pro';

var CATS = {
  backend: {label:'Backend', color:'#2563eb', kw:['backend','python','django','node','java','sql','api','spring','php','golang','c++']},
  frontend: {label:'Frontend', color:'#0d9488', kw:['frontend','react','vue','javascript','typescript','tailwind','html','css','next.js']},
  uiux: {label:'UI/UX Dizayn', color:'#db2777', kw:['figma','ui','ux','dizayn','prototip','photoshop','illustrator','brending']},
  data: {label:'Data & AI', color:'#9333ea', kw:['ai','machine learning','python','pandas','data science','deep learning','sql','statistika']},
  research: {label:'Tadqiqot', color:'#d97706', kw:['tadqiqot','analitika','maqola','akademik','so\'rovnoma','tahlil']},
  presentation: {label:'Taqdimot & PR', color:'#16a34a', kw:['pitch','taqdimot','marketing','sotuv','notiqlik','prezentatsiya']}
};
var CAT_KEYS = Object.keys(CATS);
var PROJ_CATS = {web:'Veb Dasturlash', mobile:'Mobil Ilova', ai:'Sun\'iy Intellekt', design:'Dizayn Loyihasi', research:'Tadqiqot', other:'Boshqa'};
var ST = {ok:'Qabul qilingan', invited:'Kutilmoqda', request:'So‘rov yuborilgan', declined:'Rad etilgan'};
var TASK_STATUS = {todo:'Boshlanmagan', jarayonda:'Jarayonda', bajarildi:'Bajarildi'};
var TASK_ORDER = ['todo','jarayonda','bajarildi'];

var state = {
  view: 'students', me: '', theme: 'light',
  ui: { q: '', cat: '', prStatus: '' },
  students: [], projects: [], peerReviews: []
};

function uid(){ return 'id_'+Math.random().toString(36).substr(2, 9); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function norm(s){ return String(s||'').toLowerCase().trim(); }
function initials(n){ var p=String(n||'').trim().split(/\s+/); return (((p[0]||'')[0]||'')+((p[1]||'')[0]||'')).toUpperCase(); }
function csv(str){ return String(str||'').split(/[,;\n]/).map(function(x){return x.trim();}).filter(Boolean); }
function fmtDate(s){ if(!s) return 'Belgilanmagan'; var p=s.split('-'); return p.length===3 ? p[2]+'.'+p[1]+'.'+p[0] : s; }

function toast(msg){
  var t=document.getElementById('toast');
  t.innerHTML = '✨ <span>'+esc(msg)+'</span>';
  t.classList.remove('opacity-0','translate-y-4','pointer-events-none');
  t.classList.add('opacity-100','translate-y-0');
  clearTimeout(t._timer);
  t._timer = setTimeout(function(){
    t.classList.remove('opacity-100','translate-y-0');
    t.classList.add('opacity-0','translate-y-4','pointer-events-none');
  }, 3000);
}

window.toggleDarkMode = function(){
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  save();
};

function applyTheme(){
  var isDark = state.theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  document.getElementById('theme-icon').textContent = isDark ? '☀️' : '🌙';
}

window.toggleMenu = function(){
  document.getElementById('extra-menu').classList.toggle('hidden');
};

document.addEventListener('click', function(e){
  var menu = document.getElementById('extra-menu');
  if(menu && !menu.contains(e.target) && !e.target.closest('button[onclick="toggleMenu()"]')){
    menu.classList.add('hidden');
  }
});

function studentById(id){ return state.students.find(function(s){return s.id===id;}); }
function projectById(id){ return state.projects.find(function(p){return p.id===id;}); }

function categoryScore(s, catKey){
  var kw = CATS[catKey].kw;
  var skillsText = norm(s.skills.join(' '));
  var score = 0;
  kw.forEach(function(k){
    if(skillsText.indexOf(k) >= 0) score += 25;
  });
  if(s.preferredRole === catKey) score += 20;
  return Math.min(100, score);
}

function getPeerRatingSummary(sid){
  var reviews = state.peerReviews.filter(function(r){ return r.toStudentId === sid; });
  if(!reviews.length) return { avg: 0, count: 0, tech: 0, comm: 0, punct: 0 };
  var t=0, c=0, p=0;
  reviews.forEach(function(r){ t += (r.tech||5); c += (r.comm||5); p += (r.punct||5); });
  var n = reviews.length;
  var avg = (t + c + p) / (n * 3);
  return { avg: Math.round(avg * 10) / 10, count: n, tech: Math.round((t/n)*10)/10, comm: Math.round((c/n)*10)/10, punct: Math.round((p/n)*10)/10 };
}

function getBadges(sid){
  var s = studentById(sid); if(!s) return [];
  var badges = [];
  var pr = getPeerRatingSummary(sid);
  if(s.availableHours >= 10) badges.push({label:'Faol Jamoadosh', icon:'⚡'});
  if(pr.count >= 1 && pr.avg >= 4.5) badges.push({label:'Top Reytingli', icon:'🌟'});
  if(pr.count >= 1 && pr.tech >= 4.8) badges.push({label:'Texnik Ekspert', icon:'💻'});
  if(pr.count >= 1 && pr.punct >= 4.8) badges.push({label:'Intizomli a’zo', icon:'⏱️'});
  if(s.certificates && s.certificates.length > 0) badges.push({label:'Sertifikatli', icon:'📜'});
  if(s.skills.length >= 4) badges.push({label:'Ko‘p qirrali', icon:'🛠️'});
  return badges;
}

function renderStars(rating){
  var html = '<div class="flex text-amber-400 gap-0.5" title="Reyting: '+rating+'">';
  for(var i=1; i<=5; i++){
    html += i <= Math.round(rating) ? '★' : '<span class="text-slate-300 dark:text-slate-700">★</span>';
  }
  html += '</div>';
  return html;
}

function save(){
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch(e){}
}

function load(){
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if(!raw) return false;
    var d = JSON.parse(raw);
    state = Object.assign(state, d);
    applyTheme();
    return true;
  } catch(e){ return false; }
}

function seed(){
  state.students = [
    {
      id: 'st_1', name: 'Shahnozabonu Norboyeva', faculty: 'Kompyuter Injiniringi', course: '3', direction: 'Dasturiy Injiniring',
      skills: ['Python', 'Django', 'PostgreSQL', 'REST API', 'Backend'], interests: ['AI', 'Microservices'],
      previousProjects: 'Universitet kutubxona boshqaruvi backend loyihasi (Python/Django).',
      certificates: [{name: 'Python Specialization (Coursera)', link: 'https://coursera.org'}],
      githubUrl: 'https://github.com', telegramUsername: '@shahnoza_dev', availableHours: 10, preferredRole: 'backend', color: '#2563eb'
    },
    {
      id: 'st_2', name: 'Ali Karimov', faculty: 'Axborot Texnologiyalari', course: '2', direction: 'Veb Dasturlash',
      skills: ['React', 'JavaScript', 'Tailwind CSS', 'TypeScript', 'Frontend'], interests: ['UI Design', 'WebApps'],
      previousProjects: 'Talabalar uchun online test va savollar platformasi.',
      certificates: [{name: 'Meta Frontend Developer Certificate', link: 'https://coursera.org'}],
      githubUrl: 'https://github.com', telegramUsername: '@ali_frontend', availableHours: 8, preferredRole: 'frontend', color: '#0d9488'
    },
    {
      id: 'st_3', name: 'Javlon Tursunov', faculty: 'Media va Dizayn', course: '4', direction: 'Grafik Dizayn',
      skills: ['Figma', 'UI/UX', 'Photoshop', 'Prototiplash', 'User Research'], interests: ['Mobile Apps', 'Design Systems'],
      previousProjects: 'Fintech ilovasi uchun to‘liq UI/UX dizayn maketi.',
      certificates: [{name: 'Google UX Design Certificate', link: 'https://coursera.org'}],
      portfolioUrl: 'https://behance.net', telegramUsername: '@javlon_design', availableHours: 6, preferredRole: 'uiux', color: '#db2777'
    }
  ];

  state.projects = [
    {
      id: 'pr_1', name: 'Repetitor Topish Platformasi', problem: 'Talabalar o‘zlari uchun mos va sifatli repetitor topishda qiyinchilikka uchramoqda.',
      goal: 'Talabalar va repetitorlarni o‘zaro bog‘lovchi qulay hamda ishonchli veb-platforma yaratish.',
      requiredSkills: ['Python', 'React', 'Figma', 'SQL'], requiredRoles: ['backend', 'frontend', 'uiux'],
      teamSize: 4, deadline: '2026-12-25', weeklyHours: 8, category: 'web', status: 'jarayonda',
      members: [
        { studentId: 'st_1', role: 'backend', isLeader: true, invitationStatus: 'Qabul qilingan' },
        { studentId: 'st_2', role: 'frontend', isLeader: false, invitationStatus: 'Qabul qilingan' }
      ],
      tasks: [
        { 
          id: 'tk_1', title: 'Autentifikatsiya va JWT tokenlarni ulash', assignee: 'st_1', status: 'bajarildi', deadline: '2026-11-20',
          subtasks: [{id:'sb_1', title:'Login API', done:true}, {id:'sb_2', title:'Register API', done:true}]
        },
        { 
          id: 'tk_2', title: 'Bosh sahifa komponentlari va filtrlar interfeysi', assignee: 'st_2', status: 'jarayonda', deadline: '2026-11-28',
          subtasks: [{id:'sb_3', title:'Filter UI', done:true}, {id:'sb_4', title:'Cards grid', done:false}]
        },
        { 
          id: 'tk_3', title: 'Figma dizayn asosida profil sahifasini tiklash', assignee: '', status: 'todo', deadline: '2026-12-05',
          subtasks: []
        }
      ],
      chat: [
        { id: 'm_1', studentId: 'st_1', text: 'Backend API tayyor bo‘ldi, Swagger orqali tekshirish mumkin.', time: '14:20' },
        { id: 'm_2', studentId: 'st_2', text: 'Ajoyib! Frontend interfeysga ulashni boshladim.', time: '14:25' }
      ]
    }
  ];

  state.peerReviews = [
    { id: 'r_1', projectId: 'pr_1', fromStudentId: 'st_2', toStudentId: 'st_1', tech: 5, comm: 5, punct: 5, comment: 'A’lo darajadagi dasturchi va yetakchi!' }
  ];

  state.me = 'st_1';
  save();
}

/* Navigation System */
window.go = function(viewName){
  state.view = viewName;
  renderNav();
  renderApp();
  window.scrollTo({top:0, behavior:'smooth'});
};

window.changeActiveUser = function(newId){
  state.me = newId;
  save();
  toast('Hozirgi foydalanuvchi o‘zgartirildi');
  renderNav();
  renderApp();
};

function renderNav(){
  var tabs = [
    { id: 'students', label: 'Talabalar', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>' },
    { id: 'projects', label: 'Loyihalar', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>' },
    { id: 'find', label: 'Loyiha Topish', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>' },
    { id: 'invites', label: 'Takliflar', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>' }
  ];

  var html = '';
  tabs.forEach(function(t){
    var active = state.view.indexOf(t.id) === 0;
    var cls = active 
      ? 'bg-brand-500 text-white font-bold shadow-md shadow-teal-500/20' 
      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 font-medium';
    html += '<button onclick="go(\''+t.id+'\')" class="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm transition-all '+cls+'">'+
      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">'+t.icon+'</svg>'+
      '<span>'+t.label+'</span></button>';
  });
  document.getElementById('nav-tabs').innerHTML = html;
  document.getElementById('mobile-tabs').innerHTML = html;

  var meSel = document.getElementById('me-sel');
  meSel.innerHTML = state.students.map(function(s){
    return '<option value="'+s.id+'" '+(s.id===state.me?'selected':'')+'>'+esc(s.name)+'</option>';
  }).join('');
}

function renderApp(){
  var app = document.getElementById('app');
  var v = state.view.split('/')[0];

  if(v === 'students') renderStudentsView(app);
  else if(v === 'student-form') renderStudentFormView(app, state.view.split('/')[1]);
  else if(v === 'projects') renderProjectsView(app);
  else if(v === 'project-form') renderProjectFormView(app, state.view.split('/')[1]);
  else if(v === 'project') renderProjectWorkspaceView(app, state.view.split('/')[1]);
  else if(v === 'find') renderFindView(app);
  else if(v === 'invites') renderInvitesView(app);
  else renderStudentsView(app);
}

window.setUi = function(key, el){
  state.ui[key] = el.value;
  var pos = key === 'q' ? el.selectionStart : null;
  renderApp();
  if(key === 'q'){
    var input = document.querySelector('#app input[type="search"]');
    input.focus();
    input.setSelectionRange(pos, pos);
  }
};

/* 1. TALABALAR LIST & SEARCH VIEW */
function renderStudentsView(container){
  var q = norm(state.ui.q);
  var cat = state.ui.cat;

  var list = state.students.filter(function(s){
    if(q && norm(s.name + ' ' + s.faculty + ' ' + s.direction + ' ' + s.skills.join(' ')).indexOf(q) < 0) return false;
    if(cat && categoryScore(s, cat) === 0) return false;
    return true;
  });

  var html = '<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">'+
    '<div><h1 class="font-head text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Talabalar Katalogi</h1>'+
    '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Startaplar va loyihalar uchun mos jamoadoshlarni qidiring</p></div>'+
    '<div class="flex items-center gap-2">'+
    '<button onclick="go(\'student-form\')" class="bg-brand-500 hover:bg-brand-600 text-white font-bold px-4 py-2 rounded-xl text-sm shadow-lg shadow-teal-500/20 transition-all flex items-center gap-2">+ Talaba Qo‘shish</button>'+
    '</div></div>'+

    '<div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 flex flex-col sm:flex-row gap-3">'+
    '<div class="flex-1 relative">'+
      '<input type="search" placeholder="Ism, ko‘nikma yoki fakultet bo‘yicha qidiruv..." value="'+esc(state.ui.q)+'" oninput="setUi(\'q\', this)" class="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50">'+
    '</div>'+
    '<select onchange="setUi(\'cat\', this)" class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50 cursor-pointer sm:w-56">'+
      '<option value="">Barcha Yo‘nalishlar</option>'+
      CAT_KEYS.map(function(k){ return '<option value="'+k+'" '+(state.ui.cat===k?'selected':'')+'>'+esc(CATS[k].label)+'</option>'; }).join('')+
    '</select>'+
    '</div>';

  if(!list.length){
    html += '<div class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">'+
      '<div class="text-4xl mb-3">🔍</div>'+
      '<h3 class="font-head text-lg font-bold text-slate-800 dark:text-slate-200">Hech kim topilmadi</h3>'+
      '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Qidiruv parametrlarini o‘zgartirib ko‘ring.</p>'+
      '</div>';
  } else {
    html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">';
    list.forEach(function(s){
      var pr = getPeerRatingSummary(s.id);
      var badges = getBadges(s.id);

      html += '<div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden group">'+
        '<div class="w-1.5 absolute left-0 top-0 bottom-0" style="background-color:'+(s.color||'#0d7c85')+'"></div>'+
        '<div>'+
          '<div class="flex items-start gap-3.5 mb-3">'+
            '<div class="w-12 h-12 rounded-full flex items-center justify-center font-head font-bold text-white text-base shadow-inner shrink-0" style="background-color:'+(s.color||'#0d7c85')+'">'+initials(s.name)+'</div>'+
            '<div class="overflow-hidden">'+
              '<h3 class="font-head font-bold text-base text-slate-900 dark:text-white truncate group-hover:text-brand-500 transition-colors">'+esc(s.name)+'</h3>'+
              '<p class="text-xs text-slate-500 dark:text-slate-400 truncate">'+esc(s.faculty)+' • '+esc(s.course)+'-kurs</p>'+
              '<p class="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">'+esc(s.direction)+'</p>'+
            '</div>'+
          '</div>';

      if(badges.length){
        html += '<div class="flex flex-wrap gap-1 mb-3">';
        badges.forEach(function(b){
          html += '<span class="text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 px-2 py-0.5 rounded-md flex items-center gap-1">'+b.icon+' '+esc(b.label)+'</span>';
        });
        html += '</div>';
      }

      html += '<div class="space-y-1.5 mb-4">'+
        CAT_KEYS.map(function(k){
          var score = categoryScore(s, k);
          if(score === 0) return '';
          return '<div class="flex items-center gap-2 text-xs">'+
            '<span class="w-24 shrink-0 font-medium text-slate-600 dark:text-slate-400 truncate">'+esc(CATS[k].label)+'</span>'+
            '<div class="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">'+
              '<div class="h-full rounded-full transition-all duration-500" style="width:'+score+'%; background-color:'+CATS[k].color+'"></div>'+
            '</div>'+
            '<span class="w-8 text-right font-bold text-slate-700 dark:text-slate-300">'+score+'%</span>'+
          '</div>';
        }).join('')+
      '</div>';

      html += '<div class="flex flex-wrap gap-1 mb-4">'+
        s.skills.slice(0, 5).map(function(sk){ return '<span class="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg border border-slate-200/50 dark:border-slate-700/50">'+esc(sk)+'</span>'; }).join('')+
      '</div></div>';

      html += '<div>'+
        '<div class="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">'+
          '<div>⭐ <b>'+(pr.count?pr.avg:'Yangi')+'</b> ('+pr.count+' sharh)</div>'+
          '<div>⏱️ <b>'+s.availableHours+'</b> soat/hafta</div>'+
        '</div>'+
        '<div class="flex items-center gap-2">'+
          '<button onclick="showResumeModal(\''+s.id+'\')" class="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold py-1.5 rounded-xl text-xs transition-colors">📄 Rezume / CV</button>'+
          '<button onclick="go(\'student-form/'+s.id+'\')" class="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 rounded-xl text-xs">✏️</button>'+
          '<button onclick="deleteStudent(\''+s.id+'\')" class="p-1.5 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-400 rounded-xl text-xs">🗑️</button>'+
        '</div>'+
      '</div></div>';
    });
    html += '</div>';
  }

  container.innerHTML = html;
}

/* 2. LOYIHALAR VIEW */
function renderProjectsView(container){
  var f = state.ui.prStatus;
  var list = state.projects.filter(function(p){ return !f || p.status === f; });

  var html = '<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">'+
    '<div><h1 class="font-head text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Loyihalar Ro‘yxati</h1>'+
    '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Faol jamoalar va topshiriqlar paneli</p></div>'+
    '<div class="flex items-center gap-2">'+
      '<select onchange="setUi(\'prStatus\', this)" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer">'+
        '<option value="">Barcha Holatlar</option>'+
        '<option value="ochiq" '+(f==='ochiq'?'selected':'')+'>Ochiq</option>'+
        '<option value="jarayonda" '+(f==='jarayonda'?'selected':'')+'>Jarayonda</option>'+
        '<option value="yakunlangan" '+(f==='yakunlangan'?'selected':'')+'>Yakunlangan</option>'+
      '</select>'+
      '<button onclick="go(\'project-form\')" class="bg-brand-500 hover:bg-brand-600 text-white font-bold px-4 py-2 rounded-xl text-sm shadow-lg shadow-teal-500/20 transition-all flex items-center gap-2">+ Yangi Loyiha</button>'+
    '</div></div>';

  if(!list.length){
    html += '<div class="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">'+
      '<div class="text-4xl mb-3">🚀</div>'+
      '<h3 class="font-head text-lg font-bold text-slate-800 dark:text-slate-200">Loyihalar topilmadi</h3>'+
      '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Yangi loyiha tashkil qiling va jamoa to‘plang.</p>'+
      '</div>';
  } else {
    html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">';
    list.forEach(function(p){
      var done = p.tasks.filter(function(t){ return t.status==='bajarildi'; }).length;
      var pct = p.tasks.length ? Math.round((done / p.tasks.length) * 100) : 0;
      var statusBadge = p.status === 'ochiq' ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
        : p.status === 'jarayonda' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
        : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';

      html += '<div onclick="go(\'project/'+p.id+'\')" class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-lg hover:border-brand-500/50 transition-all cursor-pointer flex flex-col justify-between group">'+
        '<div>'+
          '<div class="flex items-start justify-between gap-2 mb-2">'+
            '<h3 class="font-head font-bold text-base sm:text-lg text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">'+esc(p.name)+'</h3>'+
            '<span class="text-[11px] font-extrabold uppercase px-2.5 py-1 rounded-full shrink-0 '+statusBadge+'">'+esc(p.status)+'</span>'+
          '</div>'+
          '<p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">'+esc(p.goal)+'</p>'+
          '<div class="flex flex-wrap gap-1 mb-4">'+
            p.requiredRoles.map(function(r){ return '<span class="text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 px-2.5 py-1 rounded-lg border border-teal-200/50 dark:border-teal-800/50">'+esc(CATS[r]?CATS[r].label:r)+'</span>'; }).join('')+
          '</div>'+
        '</div>'+
        '<div>'+
          '<div class="space-y-1.5 mb-3">'+
            '<div class="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">'+
              '<span>Jarayon</span><span>'+done+'/'+p.tasks.length+' ('+pct+'%)</span>'+
            '</div>'+
            '<div class="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">'+
              '<div class="h-full bg-brand-500 rounded-full transition-all duration-500" style="width:'+pct+'%"></div>'+
            '</div>'+
          '</div>'+
          '<div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">'+
            '<span>👥 Jamoa: <b>'+p.members.length+'/'+p.teamSize+'</b></span>'+
            '<span>📅 <b>'+fmtDate(p.deadline)+'</b></span>'+
          '</div>'+
        '</div>'+
      '</div>';
    });
    html += '</div>';
  }

  container.innerHTML = html;
}

/* 3. KANBAN WORKSPACE & LOYIHA PASPORTI VIEW */
function renderProjectWorkspaceView(container, projectId){
  var p = projectById(projectId);
  if(!p){ go('projects'); return; }

  var leader = p.members.find(function(m){ return m.isLeader; });
  var leaderStudent = leader ? studentById(leader.studentId) : null;

  var html = '<button onclick="go(\'projects\')" class="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white mb-4 flex items-center gap-1">← Loyihalar ro‘yxatiga qaytish</button>'+
    
    /* ZYOR LOYIHA PASPORTI SEKSIYASI */
    '<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-6 space-y-6">'+
      '<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">'+
        '<div>'+
          '<div class="flex items-center gap-3">'+
            '<h1 class="font-head text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">'+esc(p.name)+'</h1>'+
            '<span class="text-xs font-extrabold uppercase px-3 py-1 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">'+esc(p.status)+'</span>'+
          '</div>'+
          '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Rasmiy Loyiha Pasporti va Ish Maydoni</p>'+
        '</div>'+
        '<div class="flex flex-wrap gap-2">'+
          (p.status !== 'yakunlangan' ? '<button onclick="finishProject(\''+p.id+'\')" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition-all">✅ Loyihani Yakunlash</button>' : '')+
          '<button onclick="go(\'project-form/'+p.id+'\')" class="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all">✏️ Tahrirlash</button>'+
          '<button onclick="deleteProject(\''+p.id+'\')" class="bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-400 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all">🗑️ O‘chirish</button>'+
        '</div>'+
      '</div>'+

      /* PASPORT DETAILS GRID */
      '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">'+
        '<div class="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">'+
          '<span class="text-slate-500 dark:text-slate-400 block text-xs font-medium">🎯 Asosiy Maqsad:</span>'+
          '<p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 line-clamp-2">'+esc(p.goal)+'</p>'+
        '</div>'+
        '<div class="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">'+
          '<span class="text-slate-500 dark:text-slate-400 block text-xs font-medium">⚠️ Hal etiladigan Muammo:</span>'+
          '<p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 line-clamp-2">'+esc(p.problem||'Kiritilmagan')+'</p>'+
        '</div>'+
        '<div class="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">'+
          '<span class="text-slate-500 dark:text-slate-400 block text-xs font-medium">👑 Loyiha Rahbari:</span>'+
          '<p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">'+(leaderStudent ? esc(leaderStudent.name) : 'Tayinlanmagan')+'</p>'+
        '</div>'+
        '<div class="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">'+
          '<span class="text-slate-500 dark:text-slate-400 block text-xs font-medium">📅 Topshirish Muddati:</span>'+
          '<p class="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">'+fmtDate(p.deadline)+'</p>'+
        '</div>'+
      '</div>'+
      
      '<div class="flex flex-wrap gap-2 pt-2">'+
        '<span class="text-xs font-bold text-slate-500 self-center">Talab qilingan ko‘nikmalar:</span>'+
        p.requiredSkills.map(function(sk){ return '<span class="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium px-2.5 py-1 rounded-lg border border-slate-200/50 dark:border-slate-700/50">'+esc(sk)+'</span>'; }).join('')+
      '</div>'+
    '</div>'+

    /* KANBAN DOSKA SYSTEM WITH SUB-TASKS */
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">'+
      ['todo', 'jarayonda', 'bajarildi'].map(function(colKey){
        var colTitle = colKey==='todo'?'📌 Boshlanmagan':colKey==='jarayonda'?'⚡ Jarayonda':'✅ Bajarildi';
        var colTasks = p.tasks.filter(function(t){ return t.status === colKey; });

        var colHtml = '<div class="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 flex flex-col gap-3 min-h-[400px]">'+
          '<div class="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">'+
            '<h3 class="font-head font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">'+colTitle+'</h3>'+
            '<span class="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold px-2 py-0.5 rounded-md">'+colTasks.length+'</span>'+
          '</div>';

        colTasks.forEach(function(t){
          var assignee = studentById(t.assignee);
          var sub = t.subtasks || [];
          var doneSub = sub.filter(function(x){return x.done;}).length;
          var subPct = sub.length ? Math.round((doneSub/sub.length)*100) : 0;

          colHtml += '<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm space-y-2.5 relative group">'+
            '<div class="flex items-start justify-between gap-2">'+
              '<h4 class="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">'+esc(t.title)+'</h4>'+
              '<button onclick="deleteTask(\''+p.id+'\', \''+t.id+'\')" class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 text-xs transition-opacity">✕</button>'+
            '</div>';

          // Sub-tasks (Checklist) list
          if(sub.length){
            colHtml += '<div class="space-y-1 bg-slate-50 dark:bg-slate-950 p-2 rounded-lg text-xs">'+
              '<div class="flex justify-between text-[11px] text-slate-500 mb-1"><span>Check-list</span><span>'+doneSub+'/'+sub.length+' ('+subPct+'%)</span></div>'+
              sub.map(function(sb){
                return '<label class="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">'+
                  '<input type="checkbox" '+(sb.done?'checked':'')+' onchange="toggleSubTask(\''+p.id+'\', \''+t.id+'\', \''+sb.id+'\')" class="rounded border-slate-300 text-teal-600 focus:ring-teal-500">'+
                  '<span class="'+(sb.done?'line-through text-slate-400':'')+'">'+esc(sb.title)+'</span>'+
                '</label>';
              }).join('')+
            '</div>';
          }

          colHtml += '<div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">'+
              '<span>👤 '+(assignee?esc(assignee.name):'Tayinlanmagan')+'</span>'+
              '<button onclick="cycleTask(\''+p.id+'\', \''+t.id+'\')" class="bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-700 dark:text-teal-300 font-bold px-2 py-0.5 rounded-lg text-[11px] transition-colors">Keyingi ➔</button>'+
            '</div>'+
          '</div>';
        });

        colHtml += '</div>';
        return colHtml;
      }).join('')+
    '</div>'+

    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">'+
      /* Task Creation Form */
      '<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">'+
        '<h3 class="font-head font-bold text-base text-slate-900 dark:text-white mb-3">➕ Yangi Vazifa va Sub-task Qo‘shish</h3>'+
        '<form onsubmit="addTask(event, \''+p.id+'\')" class="space-y-3">'+
          '<div><input id="tk-title" placeholder="Vazifa nomi..." required class="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50"></div>'+
          '<div><input id="tk-subtasks" placeholder="Sub-tasklar (vergul bilan ajrating)..." class="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50"></div>'+
          '<div class="grid grid-cols-2 gap-3">'+
            '<select id="tk-assignee" class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50 cursor-pointer">'+
              '<option value="">Mas’ul tayinlash</option>'+
              p.members.map(function(m){ var s=studentById(m.studentId); return s?'<option value="'+s.id+'">'+esc(s.name)+'</option>':''; }).join('')+
            '</select>'+
            '<input id="tk-deadline" type="date" class="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50">'+
          '</div>'+
          '<button type="submit" class="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-2 rounded-xl text-xs sm:text-sm transition-colors">Vazifani Saqlash</button>'+
        '</form>'+
      '</div>'+

      /* Team Members & Peer Review Status */
      '<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">'+
        '<h3 class="font-head font-bold text-base text-slate-900 dark:text-white mb-3">👥 Jamoa A’zolari va Peer Review</h3>'+
        '<div class="space-y-3 max-h-[300px] overflow-y-auto pr-1">'+
          p.members.map(function(m){
            var s = studentById(m.studentId); if(!s) return '';
            var isMe = s.id === state.me;
            return '<div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/60 dark:border-slate-800/60 text-xs sm:text-sm">'+
              '<div class="flex items-center gap-2.5">'+
                '<div class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs" style="background-color:'+s.color+'">'+initials(s.name)+'</div>'+
                '<div><div class="font-bold text-slate-900 dark:text-white">'+esc(s.name)+' '+(m.isLeader?'👑':'')+'</div><div class="text-slate-500 text-[11px]">'+esc(CATS[m.role]?CATS[m.role].label:m.role)+'</div></div>'+
              '</div>'+
              (!isMe && p.status==='yakunlangan' ? '<button onclick="openPeerReviewModal(\''+p.id+'\', \''+s.id+'\')" class="bg-saffron hover:bg-amber-500 text-slate-950 font-bold px-3 py-1 rounded-lg text-xs transition-colors">⭐ Baholash</button>' : '')+
            '</div>';
          }).join('')+
        '</div>'+
      '</div>'+
    '</div>';

  container.innerHTML = html;
}

/* 4. LOYIHA TOPISH VIEW */
function renderFindView(container){
  var meStudent = studentById(state.me);
  if(!meStudent){
    container.innerHTML = '<div class="text-center py-12"><h2 class="font-head text-lg font-bold">Iltimos, avval talaba profilini tanlang.</h2></div>';
    return;
  }

  var matches = state.projects.map(function(p){
    var roles = p.requiredRoles.length ? p.requiredRoles : CAT_KEYS;
    var bestMatch = 0;
    roles.forEach(function(r){
      var sc = categoryScore(meStudent, r);
      if(sc > bestMatch) bestMatch = sc;
    });
    return { project: p, score: bestMatch };
  }).sort(function(a,b){ return b.score - a.score; });

  var html = '<div class="mb-6">'+
    '<h1 class="font-head text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Siz uchun Mos Loyihalar</h1>'+
    '<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Sizning ko‘nikmalaringiz va qiziqishlaringiz asosida saralangan moslik ko‘rsatkichi</p>'+
    '</div>'+
    '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">';

  matches.forEach(function(m){
    var p = m.project;
    html += '<div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">'+
      '<div>'+
        '<div class="flex items-center justify-between mb-2">'+
          '<h3 class="font-head font-bold text-base text-slate-900 dark:text-white line-clamp-1">'+esc(p.name)+'</h3>'+
          '<span class="text-xs font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-full border border-teal-200/50 dark:border-teal-800/50">'+m.score+'% mos</span>'+
        '</div>'+
        '<p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">'+esc(p.goal)+'</p>'+
      '</div>'+
      '<button onclick="go(\'project/'+p.id+'\')" class="w-full bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-slate-800 dark:text-slate-200 font-bold py-2 rounded-xl text-xs transition-colors">Loyihani Ko‘rish ➔</button>'+
    '</div>';
  });

  html += '</div>';
  container.innerHTML = html;
}

/* 5. TAKLIFLAR VIEW */
function renderInvitesView(container){
  container.innerHTML = '<div class="mb-6"><h1 class="font-head text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Takliflar va So‘rovlar</h1><p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Jamoalardan kelgan takliflar va so‘rovlar boshqaruvi</p></div>'+
    '<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 dark:text-slate-400 text-sm">Hozirda sizda yangi takliflar va so‘rovlar mavjud emas.</div>';
}

/* Modals & Actions */
window.showResumeModal = function(sid){
  var s = studentById(sid); if(!s) return;
  var pr = getPeerRatingSummary(sid);
  var badges = getBadges(sid);

  var html = '<div class="space-y-4 text-xs sm:text-sm">'+
    '<div class="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">'+
      '<div class="w-14 h-14 rounded-full flex items-center justify-center font-head font-bold text-white text-lg" style="background-color:'+s.color+'">'+initials(s.name)+'</div>'+
      '<div><h3 class="font-head font-bold text-lg text-slate-900 dark:text-white">'+esc(s.name)+'</h3><p class="text-xs text-slate-500 dark:text-slate-400">'+esc(s.faculty)+' • '+esc(s.direction)+' ('+s.course+'-kurs)</p></div>'+
    '</div>'+
    '<div><b class="text-slate-700 dark:text-slate-300">⭐ Jamoaviy Reyting & Nishonlar:</b><div class="mt-1 flex items-center gap-2">'+renderStars(pr.avg)+' <span>'+pr.avg+'/5 ('+pr.count+' baholar)</span></div>'+
    '<div class="flex flex-wrap gap-1 mt-2">'+badges.map(function(b){ return '<span class="text-xs bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-md font-bold">'+b.icon+' '+b.label+'</span>'; }).join('')+'</div></div>'+
    '<div><b class="text-slate-700 dark:text-slate-300">💡 Asosiy Ko‘nikmalar:</b><div class="flex flex-wrap gap-1 mt-1">'+s.skills.map(function(k){ return '<span class="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">'+esc(k)+'</span>'; }).join('')+'</div></div>'+
    '<div><b class="text-slate-700 dark:text-slate-300">📁 Oldingi Loyihalar va Tajriba:</b><p class="text-slate-600 dark:text-slate-400 text-xs mt-0.5">'+esc(s.previousProjects||'Kiritilmagan')+'</p></div>'+
    '<div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">'+
      '<button onclick="printResume(\''+s.id+'\')" class="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold px-4 py-2 rounded-xl text-xs">🖨️ Chop etish / PDF</button>'+
      '<button onclick="closeModal()" class="bg-brand-500 text-white font-bold px-4 py-2 rounded-xl text-xs">Yopish</button>'+
    '</div>'+
  '</div>';

  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
};

window.printResume = function(sid){
  var s = studentById(sid); if(!s) return;
  var pr = getPeerRatingSummary(sid);
  var printArea = document.getElementById('printable-area');
  
  printArea.innerHTML = '<div class="p-8 max-w-2xl mx-auto bg-white text-slate-900 border border-slate-300 rounded-xl space-y-6">'+
    '<div class="border-b pb-4 flex justify-between items-center">'+
      '<div><h1 class="text-2xl font-bold">'+esc(s.name)+'</h1><p class="text-sm text-slate-600">'+esc(s.faculty)+' | '+esc(s.direction)+' ('+s.course+'-kurs)</p></div>'+
      '<div class="text-right"><div class="text-lg font-bold text-teal-700">Reyting: '+pr.avg+'/5</div><div class="text-xs text-slate-500">'+pr.count+' ta jamoaviy baho</div></div>'+
    '</div>'+
    '<div><h3 class="font-bold text-base border-b pb-1 mb-2">Ko‘nikmalar</h3><p class="text-sm">'+s.skills.join(', ')+'</p></div>'+
    '<div><h3 class="font-bold text-base border-b pb-1 mb-2">Loyiha Tajribasi</h3><p class="text-sm">'+esc(s.previousProjects||'Ma’lumot kiritilmagan')+'</p></div>'+
  '</div>';

  window.print();
};

window.openPeerReviewModal = function(pid, toSid){
  var s = studentById(toSid); if(!s) return;
  var html = '<h3 class="font-head font-bold text-base text-slate-900 dark:text-white mb-3">'+esc(s.name)+'ni Baholash</h3>'+
    '<form onsubmit="submitPeerReview(event, \''+pid+'\', \''+toSid+'\')" class="space-y-3 text-xs sm:text-sm">'+
      '<div><label class="block font-medium mb-1">🛠️ Texnik Hissa (1-5):</label><input id="pr-tech" type="number" min="1" max="5" value="5" class="w-full bg-slate-50 dark:bg-slate-950 border p-2 rounded-xl"></div>'+
      '<div><label class="block font-medium mb-1">💬 Muloqot va Jamoaviylik (1-5):</label><input id="pr-comm" type="number" min="1" max="5" value="5" class="w-full bg-slate-50 dark:bg-slate-950 border p-2 rounded-xl"></div>'+
      '<div><label class="block font-medium mb-1">⏱️ Intizom va Mas’uliyat (1-5):</label><input id="pr-punct" type="number" min="1" max="5" value="5" class="w-full bg-slate-50 dark:bg-slate-950 border p-2 rounded-xl"></div>'+
      '<div><label class="block font-medium mb-1">Fikr/Izoh:</label><textarea id="pr-comment" rows="2" class="w-full bg-slate-50 dark:bg-slate-950 border p-2 rounded-xl" placeholder="Izoh bildiring..."></textarea></div>'+
      '<div class="flex justify-end gap-2 pt-2">'+
        '<button type="button" onclick="closeModal()" class="bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-xl font-bold">Bekor qilish</button>'+
        '<button type="submit" class="bg-brand-500 text-white px-4 py-2 rounded-xl font-bold">Saqlash</button>'+
      '</div>'+
    '</form>';

  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
};

window.submitPeerReview = function(e, pid, toSid){
  e.preventDefault();
  var tech = parseInt(document.getElementById('pr-tech').value, 10)||5;
  var comm = parseInt(document.getElementById('pr-comm').value, 10)||5;
  var punct = parseInt(document.getElementById('pr-punct').value, 10)||5;
  var comment = document.getElementById('pr-comment').value.trim();

  state.peerReviews.push({
    id: uid(), projectId: pid, fromStudentId: state.me, toStudentId: toSid,
    tech: tech, comm: comm, punct: punct, comment: comment
  });
  save();
  closeModal();
  toast('Baho muvaffaqiyatli saqlandi ⭐');
  renderApp();
};

window.closeModal = function(){
  document.getElementById('modal').classList.add('hidden');
};

window.addTask = function(e, pid){
  e.preventDefault();
  var p = projectById(pid); if(!p) return;
  var title = document.getElementById('tk-title').value.trim();
  var subtasksRaw = document.getElementById('tk-subtasks').value;
  var assignee = document.getElementById('tk-assignee').value;
  var dl = document.getElementById('tk-deadline').value;
  if(!title) return;

  var subtasks = csv(subtasksRaw).map(function(stTitle){
    return { id: uid(), title: stTitle, done: false };
  });

  p.tasks.push({ id: uid(), title: title, assignee: assignee, deadline: dl, status: 'todo', subtasks: subtasks });
  save();
  toast('Vazifa va sub-tasklar qo‘shildi');
  renderApp();
};

window.toggleSubTask = function(pid, tid, sbid){
  var p = projectById(pid); if(!p) return;
  var t = p.tasks.find(function(x){ return x.id === tid; });
  if(t && t.subtasks){
    var sb = t.subtasks.find(function(x){ return x.id === sbid; });
    if(sb){
      sb.done = !sb.done;
      save();
      renderApp();
    }
  }
};

window.cycleTask = function(pid, tid){
  var p = projectById(pid); if(!p) return;
  var t = p.tasks.find(function(x){ return x.id === tid; });
  if(t){
    var idx = TASK_ORDER.indexOf(t.status);
    t.status = TASK_ORDER[(idx + 1) % TASK_ORDER.length];
    save();
    renderApp();
  }
};

window.deleteTask = function(pid, tid){
  var p = projectById(pid); if(!p) return;
  p.tasks = p.tasks.filter(function(x){ return x.id !== tid; });
  save();
  toast('Vazifa o‘chirildi');
  renderApp();
};

window.finishProject = function(pid){
  var p = projectById(pid); if(!p) return;
  p.status = 'yakunlangan';
  save();
  toast('Loyiha yakunlandi! Endi a’zolarni baholashingiz mumkin.');
  renderApp();
};

window.deleteProject = function(pid){
  state.projects = state.projects.filter(function(x){ return x.id !== pid; });
  save();
  toast('Loyiha o‘chirildi');
  go('projects');
};

window.deleteStudent = function(sid){
  state.students = state.students.filter(function(x){ return x.id !== sid; });
  save();
  toast('Talaba o‘chirildi');
  renderApp();
};

function renderStudentFormView(container, editId){
  var ed = editId ? studentById(editId) : null;
  var v = function(x){ return esc(ed?x:''); };

  container.innerHTML = '<button onclick="go(\'students\')" class="text-xs font-semibold text-slate-500 mb-4">← Orqaga</button>'+
    '<div class="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">'+
      '<h2 class="font-head text-xl font-bold mb-4 text-slate-900 dark:text-white">'+(ed?'Profilni Tahrirlash':'Yangi Talaba Ro‘yxatdan O‘tishi')+'</h2>'+
      '<form onsubmit="saveStudentForm(event, \''+(editId||'')+'\')" class="space-y-4 text-xs sm:text-sm">'+
        '<div><label class="block font-medium mb-1">Ism Familiya:</label><input id="sf-name" required value="'+v(ed&&ed.name)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '<div class="grid grid-cols-2 gap-3">'+
          '<div><label class="block font-medium mb-1">Fakultet:</label><input id="sf-faculty" required value="'+v(ed&&ed.faculty)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
          '<div><label class="block font-medium mb-1">Kurs:</label><input id="sf-course" required value="'+v(ed&&ed.course)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '</div>'+
        '<div><label class="block font-medium mb-1">Yo‘nalish:</label><input id="sf-direction" required value="'+v(ed&&ed.direction)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '<div><label class="block font-medium mb-1">Ko‘nikmalar (vergul bilan):</label><input id="sf-skills" required value="'+v(ed&&ed.skills?ed.skills.join(', '):'')+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '<div><label class="block font-medium mb-1">Haftalik ajratiladigan vaqt (soat):</label><input id="sf-hours" type="number" required value="'+(ed?ed.availableHours:8)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '<button type="submit" class="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-2.5 rounded-xl">Saqlash</button>'+
      '</form>'+
    '</div>';
}

window.saveStudentForm = function(e, editId){
  e.preventDefault();
  var name = document.getElementById('sf-name').value.trim();
  var faculty = document.getElementById('sf-faculty').value.trim();
  var course = document.getElementById('sf-course').value.trim();
  var direction = document.getElementById('sf-direction').value.trim();
  var skills = csv(document.getElementById('sf-skills').value);
  var hours = parseInt(document.getElementById('sf-hours').value, 10) || 8;

  if(editId){
    var s = studentById(editId);
    if(s){ s.name=name; s.faculty=faculty; s.course=course; s.direction=direction; s.skills=skills; s.availableHours=hours; }
  } else {
    var newSt = { id: uid(), name: name, faculty: faculty, course: course, direction: direction, skills: skills, availableHours: hours, color: '#0d7c85', preferredRole: 'frontend' };
    state.students.push(newSt);
    if(!state.me) state.me = newSt.id;
  }
  save();
  toast('Ma’lumotlar saqlandi');
  go('students');
};

function renderProjectFormView(container, editId){
  var ed = editId ? projectById(editId) : null;
  var v = function(x){ return esc(ed?x:''); };

  container.innerHTML = '<button onclick="go(\'projects\')" class="text-xs font-semibold text-slate-500 mb-4">← Orqaga</button>'+
    '<div class="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">'+
      '<h2 class="font-head text-xl font-bold mb-4 text-slate-900 dark:text-white">'+(ed?'Loyihani Tahrirlash':'Yangi Loyiha Yaratish')+'</h2>'+
      '<form onsubmit="saveProjectForm(event, \''+(editId||'')+'\')" class="space-y-4 text-xs sm:text-sm">'+
        '<div><label class="block font-medium mb-1">Loyiha Nomi:</label><input id="pf-name" required value="'+v(ed&&ed.name)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '<div><label class="block font-medium mb-1">Hal etiladigan muammo:</label><textarea id="pf-problem" rows="2" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl">'+v(ed&&ed.problem)+'</textarea></div>'+
        '<div><label class="block font-medium mb-1">Maqsad:</label><textarea id="pf-goal" required rows="2" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl">'+v(ed&&ed.goal)+'</textarea></div>'+
        '<div class="grid grid-cols-2 gap-3">'+
          '<div><label class="block font-medium mb-1">Jamoa hajmi:</label><input id="pf-size" type="number" value="'+(ed?ed.teamSize:4)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
          '<div><label class="block font-medium mb-1">Muddat:</label><input id="pf-deadline" type="date" value="'+v(ed&&ed.deadline)+'" class="w-full bg-slate-50 dark:bg-slate-950 border p-2.5 rounded-xl"></div>'+
        '</div>'+
        '<button type="submit" class="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-2.5 rounded-xl">Loyihani Saqlash</button>'+
      '</form>'+
    '</div>';
}

window.saveProjectForm = function(e, editId){
  e.preventDefault();
  var name = document.getElementById('pf-name').value.trim();
  var problem = document.getElementById('pf-problem').value.trim();
  var goal = document.getElementById('pf-goal').value.trim();
  var size = parseInt(document.getElementById('pf-size').value, 10) || 4;
  var dl = document.getElementById('pf-deadline').value;

  if(editId){
    var p = projectById(editId);
    if(p){ p.name=name; p.problem=problem; p.goal=goal; p.teamSize=size; p.deadline=dl; }
  } else {
    var newP = { id: uid(), name: name, problem: problem, goal: goal, teamSize: size, deadline: dl, category: 'web', status: 'ochiq', requiredRoles: ['backend','frontend'], requiredSkills: ['React','Python'], members: [{studentId: state.me, role: 'backend', isLeader: true}], tasks: [] };
    state.projects.push(newP);
  }
  save();
  toast('Loyiha saqlandi');
  go('projects');
};

window.exportData = function(){
  var blob = new Blob([JSON.stringify(state, null, 2)], {type: 'application/json'});
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'uniteam_pro_backup.json';
  a.click();
  toast('Ma’lumotlar eksport qilindi');
};

window.importData = function(input){
  if(!input.files || !input.files[0]) return;
  var r = new FileReader();
  r.onload = function(e){
    try {
      state = JSON.parse(e.target.result);
      save();
      applyTheme();
      toast('Import muvaffaqiyatli bajarildi');
      renderNav();
      renderApp();
    } catch(err){ toast('Faylni o‘qishda xatolik!'); }
  };
  r.readAsText(input.files[0]);
};

window.resetData = function(){
  if(confirm('Barcha ma’lumotlar namuna holatiga qaytarilsinmi?')){
    seed();
    toast('Platforma tiklandi');
    renderNav();
    renderApp();
  }
};

/* Start Application */
if(!load()) seed();
renderNav();
renderApp();

})();
