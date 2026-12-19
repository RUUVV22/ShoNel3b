import React from 'react';
import {Modal,ScrollView,StyleSheet,View} from 'react-native';
import {sheet,overlay} from '../theme/party';
import {IconKey} from './Midnight';
import {ArabicText} from './ArabicText';
import {PrimaryButton} from './PrimaryButton';
import {useLanguage} from '../context/LanguageContext';

export function PartySheet({title,children,close}){
 const {t}=useLanguage();
 return <Modal transparent visible animationType="fade" onRequestClose={close} supportedOrientations={['portrait','landscape']}>
  <View style={[styles.back,overlay]}>
   <View style={[sheet,styles.card]}>
    <View style={styles.head}>
     <ArabicText weight="extraBold" style={{flex:1,fontSize:23}}>{title}</ArabicText>
     <IconKey size={39} icon="close" label={t('إغلاق','Close')} onPress={close}/>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:14,padding:18,paddingTop:10}}>{children}</ScrollView>
   </View>
  </View>
 </Modal>
}
export function ConfirmSheet({prompt,close}){
 const {t}=useLanguage();
 if(!prompt)return null;
 return <PartySheet title={prompt.title} close={close}>
  <ArabicText style={{fontSize:17,lineHeight:27}}>{prompt.message}</ArabicText>
  <PrimaryButton title={t('تأكيد','Confirm')} variant={prompt.danger?'danger':'gold'} onPress={()=>{close();prompt.accept();}}/>
  <PrimaryButton title={t('إلغاء','Cancel')} variant="ghost" onPress={close}/>
 </PartySheet>
}
const styles=StyleSheet.create({
 back:{flex:1,alignItems:'center',justifyContent:'center',padding:15},
 card:{width:'100%',maxWidth:440,maxHeight:'94%',overflow:'hidden'},
 head:{flexDirection:'row',alignItems:'center',gap:10,padding:17,paddingBottom:5},
});
