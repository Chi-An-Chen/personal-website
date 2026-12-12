import "./legacy.js";
import { initAmbientMotion } from './ambient-motion.js?v=19';

import { reduced, tween, cancelMotion, presentation, afterPagePresentation, initDisclosures, initReveals, initExhibition } from './motion.js?v=20';

(() => {
  'use strict';
  const $ = (s,root=document) => root.querySelector(s);
  const $$ = (s,root=document) => [...root.querySelectorAll(s)];
  const ui = JSON.parse($('#ui-data').textContent);
  document.body.classList.add('interactive');
  const opening = $('#opening');
  const root = document.documentElement;
  const presented = afterPagePresentation();
  let hasPresented = false;
  let openingObserver;
  let openingPlayed = false;
  function rememberIntro(){try{sessionStorage.setItem('ca-intro-v2','1');}catch{}}
  function finishIntro(){
    if(root.dataset.intro!=='show')return;
    const height=opening.getBoundingClientRect().height;
    const y=window.scrollY;
    root.dataset.intro='skip';
    opening.classList.remove('is-playing');
    rememberIntro();
    window.scrollTo({top:Math.max(0,y-height),behavior:'instant'});
    openingObserver?.disconnect();
  }
  function startIntro(){
    if(!hasPresented||root.dataset.intro!=='show'||document.hidden||openingPlayed||reduced.matches)return;
    openingPlayed=true;
    opening.classList.add('is-playing');
    if('IntersectionObserver' in window){
      openingObserver?.disconnect();
      openingObserver=new IntersectionObserver(entries=>{
        if(entries.some(entry=>!entry.isIntersecting&&entry.boundingClientRect.bottom<=1))finishIntro();
      },{threshold:0});
      openingObserver.observe(opening);
    }
  }
  document.addEventListener('visibilitychange',()=>{
    opening?.classList.toggle('is-paused',document.hidden);
    if(!document.hidden)startIntro();
  });
  $$('.opening-enter,.opening-skip').forEach(link=>link.addEventListener('click',event=>{
    event.preventDefault();
    rememberIntro();
    const instant=reduced.matches||link.classList.contains('opening-skip');
    if(instant||!('IntersectionObserver' in window)){finishIntro();window.scrollTo({top:0,behavior:'instant'});}
    else window.scrollTo({top:opening.offsetHeight+1,behavior:'smooth'});
    history.replaceState(null,'',location.pathname+location.search+'#top');
    $('.hero h1').setAttribute('tabindex','-1');
    $('.hero h1').focus({preventScroll:true});
  }));
  $('.skip-link').addEventListener('click',()=>{finishIntro();});
  reduced.addEventListener('change',()=>{if(reduced.matches)finishIntro();});
  $('.replay-intro')?.addEventListener('click',()=>{
    openingPlayed=false;
    opening.classList.remove('is-playing');
    root.dataset.intro='show';
    history.replaceState(null,'',location.pathname+location.search);
    window.scrollTo({top:0,behavior:'instant'});
    void opening.offsetWidth;
    startIntro();
    $('.opening-skip').focus({preventScroll:true});
  });
  window.addEventListener('pagehide',()=>{if(openingPlayed && root.dataset.intro==='show')rememberIntro();});
  window.addEventListener('pageshow',event=>{if(event.persisted && openingPlayed)finishIntro();});
  const dialog = $('#project-dialog');
  const canDialog = dialog && typeof dialog.showModal === 'function';
  const ambient = initAmbientMotion();
  if (canDialog) document.body.classList.add('enhanced');

  const menuButton=$('.menu-button'), mobileNav=$('#mobile-nav');
  function setMenu(open, immediate=false){
    if(!open && menuButton.getAttribute('aria-expanded')==='false' && mobileNav.hidden)return;
    const folded='translateY(-5px) scale(.97)';
    const from=mobileNav.hidden?{opacity:0,transform:folded}:presentation(mobileNav);
    cancelMotion(mobileNav);
    document.body.classList.toggle('menu-open',open);
    menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open?ui.close:ui.menu);
    if(!open && mobileNav.contains(document.activeElement) && menuButton.getClientRects().length)menuButton.focus({preventScroll:true});
    mobileNav.inert=!open;
    mobileNav.hidden=false;
    const complete=()=>{mobileNav.hidden=!open;};
    if(immediate)complete();
    else tween(mobileNav,[from,{opacity:open?1:0,transform:open?'none':folded}],{duration:open?200:140},complete);
  }
  function closeMenu(){setMenu(false);}
  menuButton.addEventListener('click',()=>setMenu(menuButton.getAttribute('aria-expanded')!=='true'));
  $$('#mobile-nav a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mobileNav.hidden){closeMenu();menuButton.focus();}});
  document.addEventListener('click',e=>{if(!$('.site-header').contains(e.target))closeMenu();});
  document.addEventListener('focusin',e=>{if(!$('.site-header').contains(e.target))closeMenu();});
  window.addEventListener('pagehide',()=>setMenu(false,true));
  window.matchMedia('(min-width: 801px)').addEventListener('change',e=>{if(e.matches)setMenu(false,true);});

  const projectElements=$$('.project');
  const filters=$('.work-filters');
  const filterButtons=$$('[data-filter]');
  const search=$('#paper-search'),year=$('#paper-year'),papers=$$('.publication');
  const languageLink=$('.language-link');
  const alternatePath=languageLink.pathname;

  function syncLanguageLink(){
    const target=new URL(alternatePath,location.origin);
    const category=filters && $('[aria-pressed=true]',filters).dataset.filter;
    if(category && category!=='all')target.searchParams.set('category',category);
    if(year && year.value!=='all')target.searchParams.set('year',year.value);
    if(location.hash && document.getElementById(location.hash.slice(1)))target.hash=location.hash;
    languageLink.href=target.href;
  }
  function saveFilter(name,value){
    const url=new URL(location.href);
    if(value==='all')url.searchParams.delete(name);
    else url.searchParams.set(name,value);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
    syncLanguageLink();
  }
  let indicator;
  if(filters){
    indicator=document.createElement('span');
    indicator.className='filter-indicator';indicator.setAttribute('aria-hidden','true');
    filters.prepend(indicator);filters.classList.add('has-indicator');
  }
  function positionIndicator(animate=false){
    if(!indicator)return;
    const selected=$('[aria-pressed=true]',filters);
    const before=indicator.getBoundingClientRect();
    cancelMotion(indicator);
    const parent=filters.getBoundingClientRect(),target=selected.getBoundingClientRect();
    const x=target.left-parent.left-filters.clientLeft,y=target.top-parent.top-filters.clientTop;
    indicator.style.width=`${target.width}px`;indicator.style.height=`${target.height}px`;
    indicator.style.transform=`translate(${x}px,${y}px)`;
    if(animate)tween(indicator,[
      {transform:`translate(${before.left-parent.left-filters.clientLeft}px,${before.top-parent.top-filters.clientTop}px) scaleX(${before.width/target.width})`},
      {transform:`translate(${x}px,${y}px) scaleX(1)`}
    ],{duration:220});
  }
  positionIndicator();
  window.addEventListener('resize',()=>positionIndicator());
  function selectWork(button,animate=false){
    if(button.getAttribute('aria-pressed')==='true')return;
    const before=animate && new Map(projectElements.filter(p=>!p.hidden).map(p=>[p,p.getBoundingClientRect()]));
    projectElements.forEach(cancelMotion);
    filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    positionIndicator(animate);
    let count=0;
    projectElements.forEach(p=>{
      p.hidden=button.dataset.filter!=='all'&&p.dataset.category!==button.dataset.filter;
      if(!p.hidden)count++;
    });
    $('.work-count').textContent=`${String(count).padStart(2,'0')} ${ui.projects}`;
    if(!animate)return;
    const after=new Map(projectElements.filter(p=>!p.hidden).map(p=>[p,p.getBoundingClientRect()]));
    after.forEach((rect,p)=>{
      if(rect.top>=innerHeight||rect.bottom<=0)return;
      const previous=before.get(p);
      // Distant cards enter locally instead of flying in from an off-screen grid row.
      const nearby=previous&&previous.top<innerHeight&&previous.bottom>0&&Math.abs(previous.top-rect.top)<160;
      tween(p,[{translate:nearby?`${previous.left-rect.left}px ${previous.top-rect.top}px`:'0 8px',opacity:nearby?1:.4},
        {translate:'0 0',opacity:1}],{duration:240});
    });
  }
  filterButtons.forEach(button=>button.addEventListener('click',()=>{
    selectWork(button,true);
    saveFilter('category',button.dataset.filter);
  }));

  function filterPapers(){
    const q=search.value.toLocaleLowerCase().trim();let count=0;
    papers.forEach(p=>{p.hidden=!(p.dataset.search.includes(q)&&(year.value==='all'||p.dataset.year===year.value));if(!p.hidden)count++;});
    $('#paper-count').textContent=`${count} ${count===1?ui.paper:ui.papers}`;
    $('.empty-state').hidden=count!==0;
  }
  search?.addEventListener('input',filterPapers);
  year?.addEventListener('change',()=>{filterPapers();saveFilter('year',year.value);});
  $('#reset-papers')?.addEventListener('click',()=>{search.value='';year.value='all';filterPapers();saveFilter('year','all');search.focus();});

  function restoreFilters(){
    const params=new URLSearchParams(location.search);
    if(filters)selectWork(filterButtons.find(b=>b.dataset.filter===params.get('category'))||filterButtons[0]);
    if(year){
      const requested=params.get('year');
      year.value=[...year.options].some(option=>option.value===requested)?requested:'all';
      filterPapers();
    }
    syncLanguageLink();
  }
  restoreFilters();
  window.addEventListener('popstate',restoreFilters);
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreFilters();});
  window.addEventListener('hashchange',syncLanguageLink);
  languageLink.addEventListener('click',syncLanguageLink);
  let toastTimer;
  function toast(message){const el=$('#toast');clearTimeout(toastTimer);el.textContent=message;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),3000);}
  const copiedTimers=new WeakMap();
  const copyStatus=document.createElement('span');copyStatus.className='sr-only';copyStatus.setAttribute('role','status');document.body.append(copyStatus);
  $$('.copy-citation').forEach(button=>{
    const label=document.createElement('span');label.className='copy-label';label.append(...button.childNodes);
    const feedback=document.createElement('span');feedback.className='copy-feedback';feedback.setAttribute('aria-hidden','true');
    feedback.textContent=document.body.dataset.locale==='zh'?'✓ 已複製':'✓ Copied';
    button.append(label,feedback);
  });
  $$('.copy-citation').forEach(button=>button.addEventListener('click',async()=>{
    try{
      if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(button.dataset.citation);
      else {
        const field=document.createElement('textarea');field.value=button.dataset.citation;field.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();button.focus();if(!ok)throw new Error('Clipboard unavailable');
      }
      clearTimeout(copiedTimers.get(button));
      button.classList.add('is-copied');button.setAttribute('aria-label',document.body.dataset.copied);
      copyStatus.textContent=document.body.dataset.copied;
      copiedTimers.set(button,setTimeout(()=>{button.classList.remove('is-copied');button.removeAttribute('aria-label');copyStatus.textContent='';},1800));
    }catch{clearTimeout(copiedTimers.get(button));button.classList.remove('is-copied');button.removeAttribute('aria-label');toast(document.body.dataset.copyFail);}
  }));

  let lastOpener=null,detailOrigin=null,dialogClosing=false,pendingReturnFocus=null;
  let stopDetailMotion=()=>{};
  const currentRoute=()=>location.pathname+location.search+location.hash;
  function restoreOpener(opener,reveal=false){
    if(!opener?.isConnected)return;
    if(reveal && opener.closest('[hidden]')){
      selectWork(filterButtons[0]);
      saveFilter('category','all');
    }
    if(opener.closest('[hidden]'))return;
    const bounds=opener.getBoundingClientRect();
    if(reveal || bounds.top<$('.site-header').getBoundingClientRect().bottom || bounds.bottom>innerHeight){
      opener.scrollIntoView({block:'center',behavior:'instant'});
    }
    opener.focus({preventScroll:true});
  }
  function openProject(id,opener,push=true){
    const source=document.getElementById('detail-'+id);if(!source?.matches('.project-detail')||!canDialog)return;
    pendingReturnFocus=null;
    const from=dialog.open?presentation(dialog):{opacity:0,transform:'translateY(8px) scale(.985)'};
    stopDetailMotion();
    cancelMotion(dialog);dialogClosing=false;dialog.classList.remove('is-closing');
    const clone=source.cloneNode(true);clone.removeAttribute('id');
    const graphicIds=new Map($$('[id]',clone).map(el=>[el.id,`dialog-${el.id}`]));
    $$('[id]',clone).forEach(el=>el.id=graphicIds.get(el.id));
    // SVG paint references must follow the cloned IDs as well as form labels.
    $$('[fill],[stroke],[filter],[clip-path],[mask],[href]',clone).forEach(el=>{
      for(const name of ['fill','stroke','filter','clip-path','mask','href']){
        const value=el.getAttribute(name);if(!value)continue;
        const next=value.replace(/url\(#([^)]+)\)/g,(match,id)=>graphicIds.has(id)?`url(#${graphicIds.get(id)})`:match);
        if(next!==value)el.setAttribute(name,next);
        else if(value.startsWith('#')&&graphicIds.has(value.slice(1)))el.setAttribute(name,`#${graphicIds.get(value.slice(1))}`);
      }
    });
    $$('label[for]',clone).forEach(el=>el.htmlFor=`dialog-${el.htmlFor}`);
    $$('input[name]',clone).forEach(el=>el.name=`dialog-${el.name}`);
    $('h2',clone).id='dialog-title';
    $('.dialog-content').replaceChildren(clone);
    lastOpener=opener||$(`[data-project="${id}"]`);
    if(push){detailOrigin=currentRoute();history.pushState({project:id,detailOrigin},'',`#detail-${id}`);}
    if(!dialog.open){dialog.showModal();document.body.classList.add('modal-open');}
    dialog.scrollTop=0;
    const closeButton=$('.dialog-close',dialog);
    closeButton.focus({preventScroll:true});
    const current = () => clone.isConnected && dialog.open && !dialogClosing;
    const enter = () => {
      if(!current())return;
      // Fragment navigation may override the initial focus after showModal().
      if(!dialog.contains(document.activeElement))closeButton.focus({preventScroll:true});
      tween(dialog,[from,{opacity:1,transform:'none'}],{duration:260});
    };
    if(!hasPresented)presented.then(enter);
    else if(!push)requestAnimationFrame(enter);
    else enter();
    Promise.all([presented,import('./detail-motion.js?v=20')]).then(([,detail])=>{
      if(current())stopDetailMotion=detail.initProjectDetailMotion(dialog,clone);
    }).catch(()=>{});
    ambient.sync();
  }
  function closeProject(historyStep=true){
    if(!dialog.open||dialogClosing)return;
    dialogClosing=true;dialog.classList.add('is-closing');
    stopDetailMotion();ambient.sync();
    tween(dialog,[presentation(dialog),{opacity:0,transform:'translateY(8px) scale(.985)'}],{duration:200},()=>{
      dialog.close();dialogClosing=false;dialog.classList.remove('is-closing');document.body.classList.remove('modal-open');ambient.sync();
      if(historyStep&&location.hash.startsWith('#detail-')){
        const origin=history.state?.detailOrigin||detailOrigin;
        if(history.state?.project&&origin){
          pendingReturnFocus={origin,opener:lastOpener};
          history.back();
          return;
        }
        history.replaceState(null,'',location.pathname+location.search+'#work');
        restoreOpener(lastOpener,true);
        syncLanguageLink();
        return;
      }
      restoreOpener(lastOpener);
    });
  }
  if(canDialog){
    $$('.project-open').forEach(a=>a.addEventListener('click',e=>{
      if(e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
      e.preventDefault();openProject(a.dataset.project,a);
    }));
    $('.dialog-close').addEventListener('click',()=>closeProject());
    dialog.addEventListener('cancel',e=>{e.preventDefault();closeProject();});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeProject();}});
    window.addEventListener('popstate',()=>{
      if(location.hash.startsWith('#detail-')){openProject(location.hash.slice(8),null,false);return;}
      const pending=pendingReturnFocus;
      if(!pending||pending.origin!==currentRoute()){
        pendingReturnFocus=null;
        closeProject(false);
        return;
      }
      // Fragment traversal can move focus after popstate listeners have run.
      setTimeout(()=>{
        if(pendingReturnFocus!==pending)return;
        pendingReturnFocus=null;
        if(!dialog.open&&currentRoute()===pending.origin)restoreOpener(pending.opener);
      },0);
    });
    if(location.hash.startsWith('#detail-'))openProject(location.hash.slice(8),null,false);
  }

  // Keep old shared section links useful after the move to separate pages.
  const base=document.querySelector('.wordmark').pathname;
  if(document.body.dataset.page==='home'){
    const id=location.hash.slice(1);
    const destination=id==='experience'?'experience':id==='about'||id==='nvidia-dli'?'about':id==='publications'||id==='recognition'||id.startsWith('paper-')?'achievements':id==='work'||id.startsWith('project-')||id.startsWith('detail-')?'work':null;
    if(destination)location.replace(`${base}${destination}/${location.hash}`);
  }
  initDisclosures();
  presented.then(() => {
    hasPresented = true;
    startIntro();
    delete root.dataset.entry;
    initReveals();
    initExhibition();
    initNavigationPrefetch();

    // Soft blur and native controls work immediately. Keep lens generation outside the entrance.
    const fine = matchMedia('(min-width: 801px) and (hover: hover) and (pointer: fine)');
    let loaded = false;
    function loadDesktopEffects() {
      if (loaded || !fine.matches || reduced.matches || document.hidden) return;
      loaded = true;
      fine.removeEventListener('change', loadDesktopEffects);
      reduced.removeEventListener('change', loadDesktopEffects);
      document.removeEventListener('visibilitychange', loadDesktopEffects);
      import('./glass-surfaces.js?v=20').then(module => module.initGlassSurfaces()).catch(()=>{});
      if (opening) import('./pointer-motion.js?v=20').then(module => module.initPointerMotion()).catch(()=>{});
    }
    window.setTimeout(() => {
      fine.addEventListener('change', loadDesktopEffects);
      reduced.addEventListener('change', loadDesktopEffects);
      document.addEventListener('visibilitychange', loadDesktopEffects);
      loadDesktopEffects();
    }, 1100);
  });

  function initNavigationPrefetch() {
    const connection = navigator.connection;
    const hint = document.createElement('link');
    if (!hint.relList.supports?.('prefetch')) return;
    const warmed = new Set();
    function warm(link) {
      if (!link || document.hidden || connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType)) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !url.pathname.endsWith('/')) return;
      url.hash = '';
      if (warmed.has(url.href) || warmed.size >= 3) return;
      const prefetch = document.createElement('link');
      prefetch.rel = 'prefetch';
      prefetch.as = 'document';
      prefetch.href = url.href;
      warmed.add(url.href);
      document.head.append(prefetch);
    }
    const onIntent = event => warm(event.target.closest?.('a[href]'));
    for (const type of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(type, onIntent, { passive: true });
    const next = $('.hero-actions a,.page-onward a');
    if (next) window.setTimeout(() => warm(next), 1200);
  }
})();
