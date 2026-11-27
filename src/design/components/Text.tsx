import type { ReactNode } from 'react';
import {
  Text as NativeText,
  type TextProps as NativeTextProps,
} from 'react-native';
import { color, type, type ColorToken, type TypeToken } from '../tokens';

const headerVariants: readonly TypeToken[] = ['display', 'title', 'heading'];

export interface TextProps extends Pick<
  NativeTextProps,
  'numberOfLines' | 'accessibilityLabel' | 'accessible' | 'testID'
> {
  variant?: TypeToken;
  color?: ColorToken;
  align?: 'auto' | 'left' | 'center';
  children: ReactNode;
}

export function Text({
  variant = 'body',
  color: tone = 'text',
  align = 'auto',
  children,
  ...rest
}: TextProps) {
  const { maxFontSizeMultiplier, ...style } = type[variant];
  return (
    <NativeText
      {...rest}
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole={
        headerVariants.includes(variant) ? 'header' : undefined
      }
      style={[style, { color: color[tone], textAlign: align }]}
    >
      {children}
    </NativeText>
  );
}
