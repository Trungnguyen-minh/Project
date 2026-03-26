import React from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleProp, TextStyle, OpaqueColorValue } from 'react-native';

const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'clock.fill': 'history',

  'rectangle.portrait.and.arrow.right': 'login',
  'rectangle.portrait.and.arrow.right.fill': 'login',
  'rectangle.portrait.and.arrow.right.inward': 'logout',
  'rectangle.portrait.and.arrow.right.inward.fill': 'logout',

  'person.crop.circle.badge.plus': 'person-add', // sửa dấu -
} as const;

export type IconSymbolName = keyof typeof MAPPING;

interface IconSymbolProps {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
}

export default function IconSymbol({ name, size = 24, color, style }: IconSymbolProps) {
  return <MaterialIcons name={MAPPING[name]} size={size} color={color} style={style} />;
}
