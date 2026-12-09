/* ============================================================
   capture.js — Bắt yêu thú + kết quả
   ★ v1.65: thú cưng ra trận (vòng bán cầu) thay bùa; tốn Thể lực của thú
   ★ v1.74: yêu vật (Yêu Đan/Yêu Nhãn) văng ra quanh gương, chạm để nhặt;
     đánh hụt cũng có thể văng mảnh vụn. Bảng kết quả hiện sau khi nhặt xong.
   ★ v1.66: phục yêu thành công → yêu thú bị giam vào Bát Quái và tan biến
     (không thành thú cưng); người chơi nhận vật phẩm ngẫu nhiên + cơ hội
     rơi mảnh ngọc bội cùng hệ
   ============================================================ */

function doCapture(){
  var creature=GS.currentTarget;
  if(!creature) return;
  if(!creatureOnScreen||!crosshairLocked){
    showToast('Đưa yêu thú vào vòng lưỡng nghi của gương!');
    return;
  }
  /* ★ Thú cưng đang ở chính giữa vòng ra trận ★ */
  var pet=squadSelected();
  var why=squadCannotFight(pet);
  if(why){showToast(why,3500);return;}
  careGet(pet).energy=Math.max(0,careGet(pet).energy-petEnergyCost(pet));
  petRingLaunch();
  /* ★ v1.82: linh thú lao ra → va chạm với yêu thú */
  if(typeof SFX!=='undefined'){ SFX.play('petAttack'); setTimeout(function(){SFX.play('clash');},300); }

  var rate=getRate(pet.element,creature.element,creature.level,pet.level,currentAccuracy,pet);

  /* ★ Khắc chế ngũ hành giữa thú cưng và yêu thú ★ */
  var adv=getAdvantageLabel(pet.element,creature.element);
  var advText='<br><span style="font-size:11px">'+pet.emoji+' '+pet.name+' Lv.'+pet.level+' ra trận · <span style="color:'+adv.color+'">'+adv.text+' '+adv.bonus+'</span></span>';

  if(typeof LOOT_FX!=='undefined') LOOT_FX.length=0;
  if(Math.random()<rate){
    /* ★★★ THÀNH CÔNG ★★★ */
    GS.caught++;
    GS.xp+=CONFIG.XP_CAPTURE;
    GS.totalXp+=CONFIG.XP_CAPTURE;
    checkLevelUp();
    var dropText=(typeof careDropOnCapture==='function')?careDropOnCapture(creature):'';
    if(typeof lootOnCapture==='function')dropText+=lootOnCapture(creature);
    if(typeof jadeDropOnCapture==='function')dropText+=jadeDropOnCapture(creature,pet);
    if(typeof sealDropOnCapture==='function')dropText+=sealDropOnCapture(creature);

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
