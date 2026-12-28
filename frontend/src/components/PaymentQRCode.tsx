import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';

interface PaymentQRCodeProps {
  bankBin?: string;
  accountNo?: string;
  amount?: number;
  addInfo?: string;
  rawPayload?: string;
  remoteQrUrl?: string;
  alt?: string;
  className?: string;
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Build an EMVCo / NAPAS VietQR payload string so banking apps or QR scanners
 * can recognize bank BIN, account number, amount, and transfer note offline.
 */
function buildVietQrPayload(params: {
  bankBin: string;
  accountNo: string;
  amount?: number;
  addInfo?: string;
}): string {
  const bankInfo = tlv('00', params.bankBin) + tlv('01', params.accountNo);
  const merchantAccount = tlv(
    '38',
    tlv('00', 'A000000727') + tlv('01', bankInfo) + tlv('02', 'QRIBFTTA')
  );

  const amountVal =
    typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0
      ? String(Math.round(params.amount))
      : '';

  const additionalData = params.addInfo?.trim()
    ? tlv('62', tlv('08', params.addInfo.trim().slice(0, 50)))
    : '';

  const base =
    tlv('00', '01') +
    tlv('01', amountVal ? '12' : '11') +
    merchantAccount +
    tlv('53', '704') +
    (amountVal ? tlv('54', amountVal) : '') +
    tlv('58', 'VN') +
    additionalData +
    '6304';

  return base + crc16Ccitt(base);
}

export default function PaymentQRCode({
  bankBin = '970415',
  accountNo = '0123456789',
  amount,
  addInfo = '',
  rawPayload,
  remoteQrUrl,
  alt = 'QR Thanh toán',
  className = 'w-36 h-36 object-contain',
}: PaymentQRCodeProps) {
  const [localDataUrl, setLocalDataUrl] = useState<string>('');
  const [loadedRemoteUrl, setLoadedRemoteUrl] = useState<string>('');

  const qrContent = useMemo(() => {
    if (rawPayload) return rawPayload;
    return buildVietQrPayload({ bankBin, accountNo, amount, addInfo });
  }, [rawPayload, bankBin, accountNo, amount, addInfo]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(qrContent, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setLocalDataUrl(url);
      })
      .catch(() => {
        // Ignore generation failure
      });

    return () => {
      cancelled = true;
    };
  }, [qrContent]);

  useEffect(() => {
    if (!remoteQrUrl) return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setLoadedRemoteUrl(remoteQrUrl);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedRemoteUrl('');
    };
    img.src = remoteQrUrl;
    return () => {
      cancelled = true;
    };
  }, [remoteQrUrl]);

  const activeSrc =
    remoteQrUrl && loadedRemoteUrl === remoteQrUrl ? loadedRemoteUrl : localDataUrl;

  if (!activeSrc) {
    return (
      <div className={`${className} flex items-center justify-center bg-slate-100 text-[11px] text-slate-400 rounded`}>
        Đang tạo QR...
      </div>
    );
  }

  return <img src={activeSrc} alt={alt} className={className} />;
}
