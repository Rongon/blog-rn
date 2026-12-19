import { Image, View, type ImageStyle, type StyleProp } from 'react-native';
import { assetFor } from '@/data/content';
import { useBlogTheme } from '@/theme/theme';

/** 本地封面：运行时路径 → Metro 打包的静态资源编号。找不到就显示一块纸色占位。 */
export function Cover({
  source,
  style,
  resizeMode = 'cover',
  accessibilityLabel,
}: {
  source?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch';
  accessibilityLabel?: string;
}) {
  const { colors } = useBlogTheme();
  const asset = assetFor(source);
  if (!asset) {
    return (
      <View
        style={[
          { backgroundColor: colors.paperAlt },
          style as never,
        ]}
      />
    );
  }
  return (
    <Image
      source={asset}
      style={style}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
