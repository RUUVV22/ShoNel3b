import React from 'react';
import {Image} from 'react-native';
import {useLanguage} from '../context/LanguageContext';

export function BrandLogo({size=210,style}){
  const {t}=useLanguage();
  return <Image accessibilityLabel={t('شو نلعب؟','Sho Nel3b?')}
    source={size<=90
      ? t(require('../../assets/midnight/mark-ar.png'),require('../../assets/midnight/mark-en.png'))
      : t(require('../../assets/midnight/profile-ar.png'),require('../../assets/midnight/profile-en.png'))}
    style={[{width:size,height:size,borderRadius:size*.24},style]}/>;
}
