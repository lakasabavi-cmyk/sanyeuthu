/* ============================================================
   capture.js — Bắt yêu thú + kết quả
   ★ v1.65: thú cưng ra trận (vòng bán cầu) thay bùa; tốn Thể lực của thú
   ★ v1.74: yêu vật (Yêu Đan/Yêu Nhãn) văng ra quanh gương, chạm để nhặt;
     đánh hụt cũng có thể văng mảnh vụn. Bảng kết quả hiện sau khi nhặt xong.
   ★ v1.66: phục yêu thành công → yêu thú bị giam vào Bát Quái và tan biến
     (không thành thú cưng); người chơi nhận vật phẩm ngẫu nhiên + cơ hội
     rơi mảnh ngọc bội cùng hệ
   ============================================================ */

/* ★ v1.86: chiến đấu có hoạt cảnh — thú nhảy ra khỏi bán cầu, vừa nhảy vừa bắn
   quẻ bát quái màu hệ vào yêu thú, phân thắng bại xong thì nhảy về. ★ */
var _battling=false;
function doCapture(){
  if(_battling) return;
  var creature=GS.currentTarget;
  if(!creature) return;
  if(!creatureOnScreen||!crosshairLocked){
    showToast('Đưa yêu thú vào vòng lưỡng nghi của gương!');
    return;
  }
  /* ★ Thú cưng đang ở chính giữa Linh thú trận pháp ★ */
  var pet=squadSelected();
  var why=squadCannotFight(pet);
  if(why){showToast(why,3500);return;}
  careGet(pet).energy=Math.max(0,careGet(pet).energy-petEnergyCost(pet));
  /* Tỉ lệ tính ngay lúc chạm (độ chính xác khi căn giữa lúc ra lệnh) */
  var rate=getRate(pet.element,creature.element,creature.level,pet.level,currentAccuracy,pet);
  var win=Math.random()<rate;
  _battling=true;
  battlePlay(pet,function(back){
    _battling=false;
    captureResolve(creature,pet,rate,win);
    back(win?1100:450);
  });
}

function captureResolve(creature,pet,rate,win){

  /* ★ Khắc chế ngũ hành giữa thú cưng và yêu thú ★ */
  var adv=getAdvantageLabel(pet.element,creature.element);
  var advText='<br><span style="font-size:11px">'+pet.emoji+' '+pet.name+' Lv.'+pet.level+' ra trận · <span style="color:'+adv.color+'">'+adv.text+' '+adv.bonus+'</span></span>';

  if(typeof LOOT_FX!=='undefined') LOOT_FX.length=0;
  if(win){
    /* ★★★ THÀNH CÔNG ★★★ */
    GS.caught++;
    GS.xp+=CONFIG.XP_CAPTURE;
    GS.totalXp+=CONFIG.XP_CAPTURE;
    checkLevelUp();
    var dropText=(typeof careDropOnCapture==='function')?careDropOnCapture(creature):'';
    if(typeof lootOnCapture==='function')dropText+=lootOnCapture(creature);
    if(typeof jadeDropOnCapture==='function')dropText+=jadeDropOnCapture(creature,pet);
    if(typeof sealDropOnCapture==='function')dropText+=sealDropOnCapture(creature);
    if(typeof tamSetDropOnCapture==='function')dropText+=tamSetDropOnCapture(creature);
    if(typeof renameDropOnCapture==='function')dropText+=renameDropOnCapture(creature);
    dropText+=yeuPhoRecord(creature);

    /* Yêu thú bị hút vào Bát Quái rồi mới hiện bảng kết quả */
    if(typeof baguaSealAnim==='function') baguaSealAnim();
    if(typeof SFX!=='undefined') setTimeout(function(){SFX.play('sealIn');},60);
    if(typeof onCaptureSuccess==='function') onCaptureSuccess(creature);
    var showOk=function(){
      showResult(
        '☯',
        'Đã phong ấn '+creature.emoji+' <strong>'+creature.name+'</strong> vào Bát Quái!',
        'Yêu khí tan biến. +'+CONFIG.XP_CAPTURE+' XP | '+ELEMENTS[creature.element].icon+' '+ELEMENTS[creature.element].name+' Lv.'+creature.level+advText+dropText,
        'ok'
      );
    };
    /* Yêu vật văng ra khi yêu thú bị hút vào gương → nhặt xong mới hiện kết quả */
    setTimeout(function(){ if(typeof lootBurst==='function') lootBurst(showOk); else showOk(); },700);

  }else{
    /* ★★★ THẤT BẠI — Yêu thú biến mất ★★★ */
    GS.failed++;
    GS.xp+=CONFIG.XP_FAIL;
    if(GS.xp<0) GS.xp=0;
    creature.fails=(creature.fails||0)+1;
    var maxFails=(typeof FLOW!=='undefined'&&FLOW.MAX_FAILS_PER_CREATURE)||3;
    var fled=creature.fails<maxFails;

    if(typeof SFX!=='undefined') setTimeout(function(){SFX.play('monsterRoar');},420);
    var missText=(typeof lootOnMiss==='function')?lootOnMiss(creature):'';
    var showFail=function(){ showResult(
      fled?'💨':'🏃',
      fled
        ?creature.emoji+' <strong>'+creature.name+'</strong> trốn sang chỗ khác!'
        :creature.emoji+' <strong>'+creature.name+'</strong> đã chạy thoát!',
      (fled?'Trượt lần '+creature.fails+'/'+maxFails+'. Hãy tìm và thử lại.':'Đã trượt '+maxFails+' lần, yêu thú biến mất.')
        +'<br>Tỷ lệ bắt: '+Math.round(rate*100)+'%'+advText+missText,
      'fail'
    ); };
    if(missText&&typeof lootBurst==='function') setTimeout(function(){ lootBurst(showFail); },350); else showFail();

    if(typeof onCaptureFail==='function') onCaptureFail(creature);
  }

  saveState();
  updateHUD();
  petRingRender();
}

function showResult(icon,title,sub,cls){
  document.getElementById('result-icon').innerHTML=icon;
  document.getElementById('result-title').innerHTML=title;
  document.getElementById('result-sub').innerHTML=sub;
  document.getElementById('result-btn').className='result-btn '+(cls==='ok'?'ok':'fail');
  document.getElementById('result-modal').classList.add('active');
}

function closeResult(){
  document.getElementById('result-modal').classList.remove('active');
  GS.currentTarget=null;
  document.getElementById('ar-distance').style.display='none';
  if(typeof removeCreatureOnAR==='function') removeCreatureOnAR();
  if(typeof respawnFledCreature==='function') respawnFledCreature();
  if(typeof baguaAutoContinue==='function') baguaAutoContinue();
  /* ★ v1.83: bắt xong mà gương không tự dò tiếp → nhắc chạm thái cực */
  if(typeof baguaNudge==='function') setTimeout(baguaNudge,2500);
}

function checkLevelUp(){
  var need=xpForLevel(GS.level);
  if(GS.xp>=need){
    GS.xp-=need;
    GS.level++;
    if(typeof SFX!=='undefined') setTimeout(function(){SFX.play('upgrade');},1100);
    showToast('🎊 Level '+GS.level+'!',5000);
    checkLevelUp();
  }
}

/* ================================================================
   ★ v1.86: HOẠT CẢNH CHIẾN ĐẤU
   battlePlay(pet, done): thú nhảy ra → bắn quẻ → gọi done(back);
   back(delayMs) cho thú nhảy trở lại bán cầu.
   ================================================================ */
var BATTLE_TRIGRAMS=['☰','☱','☲','☳','☴','☵','☶','☷'];
function battlePlay(pet,done){
  var slot=document.querySelector('#pr-slots .pr-slot.sel .pr-ava');
  var mirror=document.getElementById('bagua-btn');
  if(!slot||!mirror){done(function(){});return;}
  var el=ELEMENTS[pet.element]||ELEMENTS.KIM;
  var sr=slot.getBoundingClientRect(),mr=mirror.getBoundingClientRect();
  var tx=mr.left+mr.width/2,ty=mr.top+mr.height/2;           /* tâm thái cực = yêu thú */
  var hx=window.innerWidth/2,hy=mr.bottom+Math.min(70,(window.innerHeight-mr.bottom)*0.35); /* chỗ thú đứng đánh */
  var home={x:sr.left+sr.width/2,y:sr.top+sr.height/2};
  var SZ=84;
  var f=document.createElement('div');
  f.className='bt-fighter';
  f.style.setProperty('--bt-c',el.color);f.style.setProperty('--bt-g',el.glow);
  f.innerHTML='<div class="bt-body">'+renderCreatureArt(pet,SZ)+'</div>';
  f.style.left=(home.x-SZ/2)+'px';f.style.top=(home.y-SZ/2)+'px';
  f.style.transform='scale(.55)';
  document.body.appendChild(f);
  var ring=document.getElementById('pet-ring');
  if(ring) ring.classList.add('battling');
  if(typeof SFX!=='undefined') SFX.play('petAttack');
  /* 1) Nhảy vòng cung ra khỏi bán cầu */
  battleJump(f,home.x,home.y,hx,hy,SZ,.55,1,420,function(){
    f.classList.add('hopping');
    /* 2) Vừa nhảy vừa bắn quẻ */
    var shots=7,i=0;
    var timer=setInterval(function(){
      if(i>=shots){clearInterval(timer);
        setTimeout(function(){
          done(function(delay){
            setTimeout(function(){
              f.classList.remove('hopping');
              var cur=document.querySelector('#pr-slots .pr-slot.sel .pr-ava')||slot;
              var s2=cur.getBoundingClientRect();
              battleJump(f,hx,hy,s2.left+s2.width/2,s2.top+s2.height/2,SZ,1,.55,380,function(){
                if(ring) ring.classList.remove('battling');
                f.remove();
              });
            },delay||0);
          });
        },320);
        return;}
      battleShoot(hx,hy-SZ*0.25,tx,ty,BATTLE_TRIGRAMS[(i*3)%8],el,i);
      i++;
    },170);
  });
}

/* Nhảy theo đường cong parabol từ (x0,y0) tới (x1,y1) */
function battleJump(node,x0,y0,x1,y1,sz,s0,s1,dur,cb){
  var t0=performance.now(),peak=Math.max(60,Math.abs(y1-y0)*0.6);
  function step(now){
    var p=Math.min(1,(now-t0)/dur),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
    var x=x0+(x1-x0)*e,y=y0+(y1-y0)*e-Math.sin(Math.PI*p)*peak,s=s0+(s1-s0)*e;
    node.style.left=(x-sz/2)+'px';node.style.top=(y-sz/2)+'px';
    node.style.transform='scale('+s+')';
    if(p<1)requestAnimationFrame(step);else if(cb)cb();
  }
  requestAnimationFrame(step);
}

/* Bắn 1 quẻ bát quái màu hệ bay vào tâm gương, trúng thì lóe sáng */
function battleShoot(x0,y0,x1,y1,glyph,el,i){
  var b=document.createElement('div');
  b.className='bt-shot';b.textContent=glyph;
  b.style.setProperty('--bt-c',el.color);b.style.setProperty('--bt-g',el.glow);
  document.body.appendChild(b);
  var side=(i%2?1:-1)*(30+Math.random()*40),t0=performance.now(),dur=300;
  function step(now){
    var p=Math.min(1,(now-t0)/dur);
    var x=x0+(x1-x0)*p+Math.sin(Math.PI*p)*side,y=y0+(y1-y0)*p;
    b.style.transform='translate('+(x-14)+'px,'+(y-14)+'px) rotate('+(p*540)+'deg) scale('+(1-p*.35)+')';
    if(p<1){requestAnimationFrame(step);return;}
    b.remove();
    var h=document.createElement('div');
    h.className='bt-hit';h.style.left=x1+'px';h.style.top=y1+'px';
    h.style.setProperty('--bt-c',el.color);h.style.setProperty('--bt-g',el.glow);
    document.body.appendChild(h);
    setTimeout(function(){h.remove();},420);
    if(typeof SFX!=='undefined'&&i%2===0) SFX.play('clash');
  }
  requestAnimationFrame(step);
}

/* ★ v1.87: Yêu phổ — ghi lại loài × hệ đã phong ấn (320 biến thể) và
   số quẻ đã thu hồi (64 quẻ = 64 mảnh Thiên Cơ La Kinh) */
function yeuPhoRecord(c){
  if(!c||!c.n||!c.lines) return '';
  if(!GS.yeuPho) GS.yeuPho={};
  var key=c.n+'_'+c.element, fresh=!GS.yeuPho[key];
  GS.yeuPho[key]=(GS.yeuPho[key]||0)+1;
  var forms=0,ques={};
  for(var k in GS.yeuPho){forms++;ques[k.split('_')[0]]=1;}
  var nq=Object.keys(ques).length;
  return '<br><span style="color:#ffcc80;font-size:12px">📜 Quẻ '+c.hex+' '+c.hexName+(fresh?' · <b>mới!</b>':'')
    +' · Yêu phổ '+forms+'/320 · Thu hồi '+nq+'/64 quẻ</span>';
}
