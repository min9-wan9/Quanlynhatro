import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  CreditCard,
  Loader2,
  Printer,
  Building2,
  Phone,
  Calendar,
  ReceiptText,
  Clock,
} from 'lucide-react';
import PaymentQRCode from './PaymentQRCode';

interface InvoiceProps {
  invoice: any;
  onRefresh: () => void;
}

const VIET_DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function readThreeDigits(num: number, readZeroHundred: boolean): string {
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const unit = num % 10;
  const parts: string[] = [];

  if (hundred > 0 || readZeroHundred) {
    parts.push(`${VIET_DIGITS[hundred]} trăm`);
    if (ten === 0 && unit > 0) parts.push('lẻ');
  }
  if (ten > 1) {
    parts.push(`${VIET_DIGITS[ten]} mươi`);
    if (unit === 1) parts.push('mốt');
    else if (unit === 5) parts.push('lăm');
    else if (unit > 0) parts.push(VIET_DIGITS[unit]);
  } else if (ten === 1) {
    parts.push('mười');
    if (unit === 5) parts.push('lăm');
    else if (unit > 0) parts.push(VIET_DIGITS[unit]);
  } else if (unit > 0) {
    parts.push(VIET_DIGITS[unit]);
  }

  return parts.join(' ');
}

function numberToVietnameseWords(amountInput: number): string {
  const amount = Math.round(Number(amountInput) || 0);
  if (amount <= 0) return 'Không đồng';

  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
  const groups: number[] = [];
  let n = amount;
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const readZeroHundred = i < groups.length - 1 && groups.slice(i + 1).some((v) => v > 0);
    const chunk = readThreeDigits(g, readZeroHundred);
    if (chunk) {
      words.push(units[i] ? `${chunk} ${units[i]}` : chunk);
    }
  }

  const sentence = `${words.join(' ').trim()} đồng`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function formatPaymentMethod(method?: string): string {
  switch (method) {
    case 'VNPAY_SANDBOX':
      return 'VNPay Sandbox';
    case 'WALLET_AUTO_PAY':
      return 'Ví AutoPay';
    case 'BANK_TRANSFER_IPN':
    case 'BANK_TRANSFER_WEBHOOK':
      return 'Chuyển khoản VietQR';
    case 'CASH':
      return 'Tiền mặt';
    default:
      return method || 'Chuyển khoản';
  }
}

export default function InvoiceDetail({ invoice, onRefresh }: InvoiceProps) {
  const [copied, setCopied] = useState(false);
  const [bankCode, setBankCode] = useState('NCB');
  const [vnpLoading, setVnpLoading] = useState(false);
  const [vnpError, setVnpError] = useState('');
  const [qrInfo, setQrInfo] = useState<{
    qrUrl: string;
    bankBin?: string;
    accountNo?: string;
    accountName?: string;
    addInfo?: string;
  } | null>(null);

  useEffect(() => {
    if (!invoice?.id || invoice.status === 'PAID') return;
    let cancelled = false;
    axios
      .get(`/api/invoices/${invoice.id}/payment-qr`)
      .then((res) => {
        if (!cancelled && res.data?.qrUrl) {
          setQrInfo(res.data);
        }
      })
      .catch(() => {
        // Use fallback QR URL below if backend lookup is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [invoice?.id, invoice?.status]);

  if (!invoice) return null;

  const transferContent = qrInfo?.addInfo || `PAY ${invoice.id}`;
  const fallbackQrUrl = `https://img.vietqr.io/image/970415-0123456789-compact.png?amount=${invoice.amount}&addInfo=${encodeURIComponent(transferContent)}&accountName=NGUYEN%20VAN%20A`;
  const qrUrl = qrInfo?.qrUrl || fallbackQrUrl;

  const elecUsage = Number(invoice.elecUsage || 0);
  const elecPrice = Number(invoice.elecPrice || 3500);
  const elecTotal = elecUsage * elecPrice;

  const waterUsage = Number(invoice.waterUsage || 0);
  const waterPrice = Number(invoice.waterPrice || 20000);
  const waterTotal = waterUsage * waterPrice;

  const otherCosts = Number(invoice.otherCosts || 0);
  const rawRoomPrice = Number(invoice.roomPrice || 0);
  const totalAmount = Number(invoice.amount || 0);
  const roomPrice =
    rawRoomPrice > 0
      ? rawRoomPrice
      : elecTotal + waterTotal + otherCosts === 0
        ? totalAmount
        : Math.max(0, totalAmount - elecTotal - waterTotal - otherCosts);

  const payments: any[] = Array.isArray(invoice.payments) ? invoice.payments : [];
  const totalPaid =
    invoice.status === 'PAID' && payments.length === 0
      ? totalAmount
      : payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const remainingAmount = Math.max(0, totalAmount - totalPaid);

  const roomLabel =
    invoice.room && invoice.room !== 'Unknown'
      ? invoice.room
      : invoice.user?.contracts?.[0]?.room?.roomNumber || '—';
  const tenantName = invoice.tenant && invoice.tenant !== 'Unknown'
    ? invoice.tenant
    : invoice.user?.fullName || 'Khách thuê';
  const tenantPhone = invoice.user?.phone || '—';
  const landlordName = invoice.landlord?.fullName || 'SmartHost';
  const landlordPhone = invoice.landlord?.phone || '0901 234 567';
  const createdDateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString('vi-VN')
    : new Date().toLocaleDateString('vi-VN');

  const statusMeta =
    invoice.status === 'PAID'
      ? {
          label: 'ĐÃ THANH TOÁN',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-500',
          icon: CheckCircle,
        }
      : invoice.status === 'PARTIAL'
        ? {
            label: 'THU MỘT PHẦN',
            badgeClass: 'bg-amber-50 text-amber-700 border-amber-500',
            icon: Clock,
          }
        : invoice.status === 'OVERDUE'
          ? {
              label: 'QUÁ HẠN',
              badgeClass: 'bg-rose-50 text-rose-700 border-rose-500',
              icon: AlertCircle,
            }
          : {
              label: 'CHỜ THANH TOÁN',
              badgeClass: 'bg-rose-50 text-rose-700 border-rose-400',
              icon: AlertCircle,
            };

  const StatusIcon = statusMeta.icon;

  const handleCopy = () => {
    navigator.clipboard.writeText(transferContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVNPayCheckout = async () => {
    setVnpLoading(true);
    setVnpError('');
    try {
      const res = await axios.post('/api/payments/vnpay/create-url', {
        invoiceId: invoice.id,
        bankCode,
        clientOrigin: window.location.origin,
      });
      if (res.data?.success && res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        setVnpError(res.data?.message || 'Không thể tạo link thanh toán VNPay Sandbox.');
        setVnpLoading(false);
      }
    } catch (err: any) {
      setVnpError(
        err.response?.data?.message ||
          'Không kết nối được máy chủ thanh toán. Kiểm tra backend hoặc dữ liệu hóa đơn.'
      );
      setVnpLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-300 max-w-xl w-full mx-auto max-h-[90vh] overflow-y-auto print:shadow-none print:border-0 print:max-h-none">
      {/* Top Action Bar */}
      <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-slate-200">
          <ReceiptText size={15} className="text-indigo-400" />
          <span>Phiếu báo tiền phòng & dịch vụ</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
        >
          <Printer size={14} /> In phiếu / PDF
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Receipt Paper Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-dashed border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-base">
              <Building2 size={18} />
              <span>NHÀ TRỌ {landlordName.toUpperCase()}</span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Phone size={12} /> Hotline BQL: <strong className="text-slate-700">{landlordPhone}</strong>
            </p>
            <p className="text-xs text-slate-500">
              Kỳ thu: <strong className="text-slate-800">{invoice.title}</strong>
            </p>
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="text-xs text-slate-500 font-mono">
              Số phiếu: <strong className="text-slate-800">#INV-{invoice.id.substring(0, 8).toUpperCase()}</strong>
            </div>
            <div className="text-xs text-slate-500 flex sm:justify-end items-center gap-1">
              <Calendar size={12} /> Ngày lập: <span className="font-medium text-slate-700">{createdDateStr}</span>
            </div>
            <div className="text-xs text-slate-500">
              Hạn thanh toán: <strong className="text-rose-600">{invoice.dueDate}</strong>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border-2 text-xs font-extrabold tracking-wide ${statusMeta.badgeClass}`}
            >
              <StatusIcon size={14} />
              {statusMeta.label}
            </div>
          </div>
        </div>

        {/* Customer & Room Box */}
        <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
          <div>
            <p className="text-slate-400 font-medium">Khách thuê</p>
            <p className="text-sm font-bold text-slate-800 mt-0.5">{tenantName}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">Phòng</p>
            <p className="text-sm font-bold text-indigo-700 mt-0.5">Phòng {roomLabel}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">Số điện thoại</p>
            <p className="font-semibold text-slate-700 mt-0.5">{tenantPhone}</p>
          </div>
          <div>
            <p className="text-slate-400 font-medium">Hình thức thu</p>
            <p className="font-semibold text-slate-700 mt-0.5">VNPay / VietQR / Ví</p>
          </div>
        </div>

        {/* Itemized Invoice Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider font-bold border-b border-slate-200">
                <th className="py-2.5 px-3 w-10 text-center">STT</th>
                <th className="py-2.5 px-3">Khoản mục</th>
                <th className="py-2.5 px-3 text-right">Đơn giá × SL</th>
                <th className="py-2.5 px-3 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2.5 px-3 text-center text-slate-400 font-mono">1</td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">Tiền thuê phòng</td>
                <td className="py-2.5 px-3 text-right text-xs text-slate-500">
                  {roomPrice.toLocaleString('vi-VN')} × 1 tháng
                </td>
                <td className="py-2.5 px-3 text-right font-semibold">
                  {roomPrice.toLocaleString('vi-VN')} ₫
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-center text-slate-400 font-mono">2</td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">Tiền điện sinh hoạt</td>
                <td className="py-2.5 px-3 text-right text-xs text-slate-500">
                  {elecPrice.toLocaleString('vi-VN')} × {elecUsage} kWh
                </td>
                <td className="py-2.5 px-3 text-right font-semibold">
                  {elecTotal.toLocaleString('vi-VN')} ₫
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-center text-slate-400 font-mono">3</td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">Tiền nước sinh hoạt</td>
                <td className="py-2.5 px-3 text-right text-xs text-slate-500">
                  {waterPrice.toLocaleString('vi-VN')} × {waterUsage} m³
                </td>
                <td className="py-2.5 px-3 text-right font-semibold">
                  {waterTotal.toLocaleString('vi-VN')} ₫
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-center text-slate-400 font-mono">4</td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">Phí dịch vụ / Khác</td>
                <td className="py-2.5 px-3 text-right text-xs text-slate-500">
                  Wifi, rác, vệ sinh
                </td>
                <td className="py-2.5 px-3 text-right font-semibold">
                  {otherCosts.toLocaleString('vi-VN')} ₫
                </td>
              </tr>
            </tbody>
          </table>

          {/* Summary Footer */}
          <div className="bg-indigo-50/70 border-t border-slate-200 px-4 py-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">Tổng cộng hóa đơn</span>
              <span className="text-xl font-extrabold text-indigo-700">
                {totalAmount.toLocaleString('vi-VN')} ₫
              </span>
            </div>
            <p className="text-xs text-slate-600 italic">
              Bằng chữ: <strong className="not-italic text-slate-800">{numberToVietnameseWords(totalAmount)}</strong>
            </p>
            {(totalPaid > 0 || invoice.status === 'PARTIAL') && (
              <div className="pt-2 mt-2 border-t border-indigo-200/70 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Đã thanh toán: </span>
                  <strong className="text-emerald-700">{totalPaid.toLocaleString('vi-VN')} ₫</strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">Còn lại: </span>
                  <strong className="text-rose-600">{remainingAmount.toLocaleString('vi-VN')} ₫</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Payment History if any */}
        {payments.length > 0 && (
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3.5 space-y-2">
            <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Lịch sử giao dịch đã ghi nhận
            </p>
            <div className="space-y-1.5">
              {payments.map((p: any, idx: number) => (
                <div
                  key={p.id || idx}
                  className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-emerald-100"
                >
                  <div>
                    <span className="font-semibold text-slate-800">
                      {formatPaymentMethod(p.method)}
                    </span>
                    {p.transactionId && (
                      <span className="ml-2 font-mono text-[11px] text-slate-400">
                        {p.transactionId}
                      </span>
                    )}
                    <p className="text-[11px] text-slate-400">
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleString('vi-VN') : ''}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-700">
                    +{Number(p.amount || 0).toLocaleString('vi-VN')} ₫
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment Methods if NOT PAID */}
        {invoice.status !== 'PAID' && (
          <div className="border-t border-slate-200 pt-4 space-y-4 print:hidden">
            {/* VNPay Sandbox */}
            <div className="bg-sky-50/80 border border-sky-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="bg-[#005BAA] text-white text-[11px] font-black px-2 py-0.5 rounded">
                    VNPAY
                  </span>
                  <span className="text-sm font-bold text-slate-800">Thanh toán VNPay Sandbox</span>
                </div>
                <span className="text-[11px] font-semibold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">
                  Test Mode
                </span>
              </div>

              <select
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                className="w-full bg-white border border-sky-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="NCB">Thẻ nội địa NCB (Thẻ test mặc định)</option>
                <option value="VNBANK">Thẻ ATM / Tài khoản ngân hàng nội địa</option>
                <option value="VNPAYQR">Cổng VNPAYQR</option>
                <option value="INTCARD">Thẻ thanh toán quốc tế</option>
                <option value="">Chọn trực tiếp trên cổng VNPay</option>
              </select>

              {vnpError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {vnpError}
                </p>
              )}

              <button
                type="button"
                onClick={handleVNPayCheckout}
                disabled={vnpLoading}
                className="w-full bg-[#005BAA] hover:bg-[#004A8D] disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm text-sm"
              >
                {vnpLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CreditCard size={16} />
                )}
                Thanh toán giả lập qua VNPay ({remainingAmount.toLocaleString('vi-VN')} ₫)
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                Không trừ tiền thật • Thẻ test NCB: <span className="font-mono font-semibold">9704198526191432198</span> / OTP <span className="font-mono font-semibold">123456</span>
              </p>
            </div>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-3 text-xs font-medium text-slate-400">
                hoặc chuyển khoản VietQR
              </span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex flex-col items-center justify-center">
                <div className="p-2 border border-indigo-100 rounded-xl bg-white shadow-sm inline-block">
                  <PaymentQRCode
                    bankBin={qrInfo?.bankBin || '970415'}
                    accountNo={qrInfo?.accountNo || '0123456789'}
                    amount={remainingAmount > 0 ? remainingAmount : totalAmount}
                    addInfo={transferContent}
                    remoteQrUrl={qrUrl}
                    alt="VietQR"
                    className="w-36 h-36 object-contain"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1.5 font-medium">
                  Quét bằng App Ngân hàng / MoMo / ZaloPay
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs space-y-1">
                  <p className="text-slate-500">
                    Chủ TK: <strong className="text-slate-800">{qrInfo?.accountName || 'NGUYEN VAN A'}</strong>
                  </p>
                  <p className="text-slate-500">
                    Số TK: <strong className="font-mono text-slate-800">{qrInfo?.accountNo || '0123456789'}</strong>
                  </p>
                </div>

                <div className="bg-indigo-50 rounded-lg p-2.5 border border-indigo-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-indigo-500 font-semibold uppercase">
                      Nội dung CK
                    </p>
                    <p className="text-xs font-bold text-indigo-900 font-mono truncate">
                      {transferContent}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex-shrink-0 bg-white p-1.5 rounded-lg text-indigo-600 shadow-sm border border-indigo-200 hover:bg-indigo-600 hover:text-white transition-colors"
                    title="Copy nội dung chuyển khoản"
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onRefresh}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 px-3 rounded-lg transition-colors"
                >
                  Tôi đã chuyển khoản - Kiểm tra lại
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
