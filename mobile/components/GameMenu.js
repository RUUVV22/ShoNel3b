import React,{useState} from 'react';
import {IconKey} from './Midnight';
import {PartySheet,ConfirmSheet} from './PartySheet';
import {PrimaryButton} from './PrimaryButton';
import {Community} from './Community';
import {useLanguage} from '../context/LanguageContext';
import {useGame} from '../context/GameContext';

export function GameMenu({navigation,size=40}){
 const [page,open]=useState(null);
 const {t}=useLanguage();
 const {actions,muted,toggleMute,gameState}=useGame();
 const host=gameState?.hostId===gameState?.currentPlayerId;
 const close=()=>open(null);
 const back=()=>open('menu');
 return <>
  <IconKey size={size} icon="menu" label={t('قائمة اللعب','Game menu')} onPress={back}/>
  {page==='menu'&&<PartySheet title={t('قائمة اللعب','Game menu')} close={close}>
    <PrimaryButton title={t('كمّل اللعب','Resume')} onPress={close}/>
    <PrimaryButton variant="ghost" title={t('الإعدادات','Settings')} onPress={()=>open('settings')}/>
    <PrimaryButton variant="ghost" title={muted?t('إلغاء الكتم','Unmute'):t('كتم الصوت','Mute')} onPress={toggleMute}/>
    <PrimaryButton variant="ghost" title={t('العودة','Back')} icon="home-outline" onPress={()=>{close();navigation.goBack();}}/>
    {host&&<PrimaryButton variant="ghost" title={t('العودة للّمة','Return to lobby')} onPress={()=>open('lobby')}/>}
    <PrimaryButton variant="danger" title={t('مغادرة الغرفة','Leave room')} onPress={()=>open('leave')}/>
  </PartySheet>}
  {page==='settings'&&<Community mode="settings" close={back}/>}
  {page==='lobby'&&<ConfirmSheet close={back} prompt={{title:t('العودة للّمة','Return to lobby'),message:t('تنهي الجولة وترجّع الكل للّمة؟','End this game for everyone?'),accept:()=>{close();if(gameState.selectedGameId==='MEN_WARAHA')actions.closeCase();else actions.returnToLobby();}}}/>}
  {page==='leave'&&<ConfirmSheet close={back} prompt={{title:t('تترك اللّمّة؟','Leave room?'),message:t('رح تخسر مقعدك إذا غادرت الغرفة.','Leaving releases your seat.'),danger:true,accept:()=>{close();actions.leaveRoom();}}}/>}
 </>
}
