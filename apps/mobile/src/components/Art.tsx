import { art, type ArtName } from '@yalla/shared';
import type { ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

type Props = { name: ArtName; width: number; height: number; style?: ViewStyle };

/** One of the prototype's drawings. Decorative, so screen readers skip it. */
export function Art({ name, width, height, style }: Props) {
  return (
    <SvgXml
      xml={art[name]}
      width={width}
      height={height}
      style={[{ position: 'absolute' }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
