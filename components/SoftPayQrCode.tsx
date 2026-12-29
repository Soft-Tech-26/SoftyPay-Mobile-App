import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { create as createQr } from 'qrcode/lib/core/qrcode';
import { SoftPayLogo } from './SoftPayLogo';

const quietZone = 4;

type SoftPayQrCodeProps = {
  value: string;
  size?: number;
};

type QrMatrix = { size: number; darkModules: Array<{ row: number; column: number }> };

export function SoftPayQrCode({ value, size = 96 }: SoftPayQrCodeProps) {
  const matrix = useMemo<QrMatrix>(() => {
    const qr = createQr(value, { errorCorrectionLevel: 'H' });
    const darkModules: Array<{ row: number; column: number }> = [];
    for (let row = 0; row < qr.modules.size; row += 1) {
      for (let column = 0; column < qr.modules.size; column += 1) {
        if (qr.modules.get(row, column)) darkModules.push({ row, column });
      }
    }
    return { size: qr.modules.size, darkModules };
  }, [value]);

  const moduleSize = size / (matrix.size + quietZone * 2);
  const logoPlateSize = size * 0.28;
  const logoSize = size * 0.18;

  return (
    <View accessibilityLabel="Softypay payment QR code" style={{ height: size, width: size }}>
      <Svg height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect fill="#FFFFFF" height={size} rx={12} width={size} x={0} y={0} />
        {matrix.darkModules.map(({ row, column }) => (
          <Rect key={`${row}-${column}`} fill="#15213B" height={moduleSize + 0.35} width={moduleSize + 0.35} x={(column + quietZone) * moduleSize} y={(row + quietZone) * moduleSize} />
        ))}
      </Svg>
      <View style={[styles.logoPlate, { borderRadius: logoPlateSize * 0.25, height: logoPlateSize, left: (size - logoPlateSize) / 2, top: (size - logoPlateSize) / 2, width: logoPlateSize }]}>
        <SoftPayLogo compact showWordmark={false} size={logoSize} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logoPlate: { alignItems: 'center', backgroundColor: '#FFFFFF', justifyContent: 'center', position: 'absolute' },
});
