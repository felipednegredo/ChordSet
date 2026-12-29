import createQr from 'qrcode-generator';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

export function SongQr({ value }: { value: string }) {
  const { size, path } = useMemo(() => {
    const qr = createQr(0, 'M');
    qr.addData(value, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    let path = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n;) {
        if (!qr.isDark(y, x)) {
          x++;
          continue;
        }
        const start = x;
        while (x < n && qr.isDark(y, x)) x++;
        path += `M${start + 4} ${y + 4}h${x - start}v1H${start + 4}z`;
      }
    }
    return { size: n + 8, path };
  }, [value]);
  return (
    <View
      accessible
      accessibilityLabel="QR Code das cifras"
      style={{ width: '100%', maxWidth: 420, aspectRatio: 1, alignSelf: 'center' }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`}>
        <Rect width={size} height={size} fill="white" />
        <Path d={path} fill="black" />
      </Svg>
    </View>
  );
}
