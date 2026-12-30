import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeBox({ value, size = 148 }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(String(value || 'IMPACT'), {
      width: size * 2,
      margin: 1,
      color: { dark: '#2E1065', light: '#FFFFFF' }
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 14,
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#2E1065',
          fontSize: 12
        }}
      >
        QR...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR ${value}`}
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        background: '#fff',
        padding: 6,
        boxShadow: '0 6px 18px rgba(0,0,0,0.18)'
      }}
    />
  );
}
