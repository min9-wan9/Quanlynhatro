import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import Sidebar from '../components/Sidebar';
import KPICard from '../components/KPICard';
import InvoiceDetail from '../components/InvoiceDetail';
import ContractDetail from '../components/ContractDetail';
import CheckOutProcessModal from '../components/CheckOutProcessModal';
import PaymentQRCode from '../components/PaymentQRCode';
import { 
  Home, CheckCircle, Wallet, AlertCircle, Plus, RefreshCw, Eye, 
  ReceiptText, Edit, Trash2, UserPlus, X, Zap, Droplets, 
  FileSignature, BellRing, Calculator, TrendingUp, Filter, QrCode,
  FileSpreadsheet, Upload, Download
} from 'lucide-react';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [rooms, setRooms] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [adminIssues, setAdminIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showTenantModal, setShowTenantModal] = useState(false);
  const [showCreateContractModal, setShowCreateContractModal] = useState(false);
  const [showEditInvoiceModal, setShowEditInvoiceModal] = useState(false);
  const [showExtendContractModal, setShowExtendContractModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<any>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [selectedContract, setSelectedContract] = useState<any>(null);
  const [selectedCheckOutRequest, setSelectedCheckOutRequest] = useState<any>(null);

  // Utilities Excel import/export state
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [utilityMonth, setUtilityMonth] = useState<number>(new Date().getMonth() + 1);
  const [utilityYear, setUtilityYear] = useState<number>(new Date().getFullYear());
  const [excelFileName, setExcelFileName] = useState('');
  const [excelSaving, setExcelSaving] = useState(false);
  const [excelPreviewRows, setExcelPreviewRows] = useState<Array<{
    rowNumber: number;
    roomNumber: string;
    tenantName: string;
    elecPrev: number;
    powerNumber: number;
    waterPrev: number;
    waterNumber: number;
    month: number;
    year: number;
    valid: boolean;
    message: string;
  }> | null>(null);
  
  // Forms
  const [roomForm, setRoomForm] = useState({ roomNumber: '', price: '', area: '', status: 'AVAILABLE' });
  const [tenantForm, setTenantForm] = useState({ id: '', name: '', phone: '', password: '' });
  const [contractForm, setContractForm] = useState({ id: '', room: '', tenant: '', idCard: '', phone: '', price: '', deposit: '', startDate: '', endDate: '', equipments: '' });
  const [extendForm, setExtendForm] = useState({
    contractId: '',
    room: '',
    tenant: '',
    currentEndDate: '',
    months: '6',
    newEndDate: '',
    newPrice: '',
  });
  const [invoiceForm, setInvoiceForm] = useState({
    id: '',
    userId: '',
    title: '',
    roomPrice: '0',
    elecUsage: '0',
    elecPrice: '3500',
    waterUsage: '0',
    waterPrice: '20000',
    otherCosts: '0',
    amount: '0',
    dueDate: '',
    status: 'PENDING',
  });

  // Mock data fallbacks
  const mockRooms = [
    { id: '1', roomNumber: '101', price: 3000000, status: 'OCCUPIED', tenant: 'Nguyễn Văn A', phone: '0911111111', elecPrev: 120, elecCurr: 200, waterPrev: 15, waterCurr: 20 },
    { id: '2', roomNumber: '102', price: 3500000, status: 'OCCUPIED', tenant: 'Trần Thị B', phone: '0922222222', elecPrev: 310, elecCurr: 380, waterPrev: 40, waterCurr: 48 },
    { id: '3', roomNumber: '201', price: 3000000, status: 'AVAILABLE', tenant: '', phone: '' },
    { id: '4', roomNumber: '202', price: 4000000, status: 'MAINTENANCE', tenant: '', phone: '' }
  ];

  const mockInvoices = [
    { id: 'inv-1', title: 'Hóa đơn T10 - P.101', room: '101', tenant: 'Nguyễn Văn A', amount: 3350000, status: 'PENDING', dueDate: '15/10/2026' },
    { id: 'inv-2', title: 'Hóa đơn T10 - P.102', room: '102', tenant: 'Trần Thị B', amount: 3950000, status: 'PAID', dueDate: '15/10/2026' }
  ];

  const mockContracts = [
    { id: 'c-1', room: '101', tenant: 'Nguyễn Văn A', startDate: '01/01/2026', endDate: '01/01/2027', status: 'ACTIVE' },
    { id: 'c-2', room: '102', tenant: 'Trần Thị B', startDate: '15/05/2026', endDate: '15/05/2027', status: 'ACTIVE' }
  ];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [roomsRes, invoicesRes, contractsRes, issuesRes] = await Promise.all([
        axios.get('/api/rooms'),
        axios.get('/api/invoices'),
        axios.get('/api/contracts'),
        axios.get('/api/issues')
      ]);
      setAdminIssues(issuesRes.data || []);
      setRooms((roomsRes.data || []).map((r: any) => {
        const utils = r.utilityReadings || [];
        const curr = utils[0] || { powerNumber: 0, waterNumber: 0 };
        const prev = utils[1] || { powerNumber: 0, waterNumber: 0 };
        return {
          ...r,
          tenant: r.contracts?.[0]?.user?.fullName || '',
          phone: r.contracts?.[0]?.user?.phone || '',
          userId: r.contracts?.[0]?.user?.id || '',
          elecCurr: curr.powerNumber,
          waterCurr: curr.waterNumber,
          elecPrev: prev.powerNumber,
          waterPrev: prev.waterNumber,
        };
      }));
      setInvoices((invoicesRes.data || []).map((inv: any) => ({
        ...inv,
        id: inv.id,
        title: inv.title,
        amount: inv.amount,
        status: inv.status,
        dueDate: new Date(inv.dueDate).toLocaleDateString('vi-VN'),
        room: inv.user?.contracts?.[0]?.room?.roomNumber || 'Unknown',
        tenant: inv.user?.fullName || 'Unknown'
      })));
      
      setContracts((contractsRes.data || []).map((c: any) => ({
        ...c,
        id: c.id,
        room: c.room?.roomNumber || 'Unknown',
        tenant: c.user?.fullName || 'Unknown',
        rawStatus: c.status,
        rawEndDate: c.endDate,
        startDate: new Date(c.startDate).toLocaleDateString('vi-VN'),
        endDate: new Date(c.endDate).toLocaleDateString('vi-VN'),
        status:
          c.status === 'TERMINATED'
            ? 'TERMINATED'
            : new Date(c.endDate).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000
              ? 'WARNING'
              : 'ACTIVE',
        price: c.price || 0,
        deposit: c.deposit || 0,
        equipments: c.equipments ? c.equipments.split(',') : [],
        checkOutRequest: c.checkOutRequest
      })));
    } catch (error) {
      setRooms(mockRooms);
      setInvoices(mockInvoices);
      setContracts(mockContracts);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const simulateWebhook = async (invoiceId: string, amount: number) => {
    try {
      await axios.post('/api/payments/webhook', {
        transactionId: `TXN_${Date.now()}`,
        transferAmount: amount,
        content: `Thanh toan PAY ${invoiceId}`,
        bankCode: 'MOCKBANK'
      }, { headers: { 'Authorization': 'test_secret_123' } });
      fetchData(); 
    } catch (error) {
      setInvoices(prev => prev.map(i => i.id === invoiceId ? {...i, status: 'PAID'} : i));
    }
  };

  const handleDeleteContract = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa hợp đồng này? Mọi lịch sử và yêu cầu Check-out liên quan cũng sẽ bị xóa.')) return;
    try {
      await axios.delete(`/api/contracts/${id}`);
      fetchData();
      alert('Đã xóa hợp đồng thành công!');
    } catch (err) {
      alert('Lỗi khi xóa hợp đồng!');
    }
  };

  const openEditContract = (c: any) => {
    // Chuyển đổi định dạng ngày từ DD/MM/YYYY sang YYYY-MM-DD
    const parseDate = (dString: string) => {
      if (!dString) return '';
      const parts = dString.split('/');
      if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      return dString;
    };

    setContractForm({
      id: c.id,
      room: c.room || '',
      tenant: c.tenant || '',
      phone: c.user?.phone || '',
      idCard: c.user?.idCard || '',
      price: c.price ? c.price.toString() : '',
      deposit: c.deposit ? c.deposit.toString() : '',
      startDate: parseDate(c.startDate),
      endDate: parseDate(c.endDate),
      equipments: c.equipments ? c.equipments.join(', ') : ''
    });
    setShowCreateContractModal(true);
  };


  // ROOM CRUD
  const openRoomModal = (room?: any) => {
    setSelectedRoom(room || null);
    if (room) {
      setRoomForm({ roomNumber: room.roomNumber, price: room.price.toString(), area: room.area?.toString() || '', status: room.status });
    } else {
      setRoomForm({ roomNumber: '', price: '', area: '', status: 'AVAILABLE' });
    }
    setShowRoomModal(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...roomForm, price: Number(roomForm.price), area: Number(roomForm.area || 0) };
    try {
      if (selectedRoom) {
        await axios.put(`/api/rooms/${selectedRoom.id}`, data);
      } else {
        await axios.post('/api/rooms', data);
      }
      fetchData();
    } catch (error) {
      console.error(error);
      alert('Có lỗi xảy ra khi lưu phòng!');
    }
    setShowRoomModal(false);
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa phòng này?')) return;
    try {
      await axios.delete(`/api/rooms/${id}`);
      fetchData();
    } catch (error) {
      console.error(error);
      alert('Có lỗi xảy ra khi xóa phòng!');
    }
  };

  const openTenantModal = (room: any, isEdit = false) => {
    setSelectedRoom(room);
    if (isEdit) {
      setTenantForm({ id: room.userId, name: room.tenant, phone: room.phone, password: '' });
    } else {
      setTenantForm({ id: '', name: '', phone: '', password: '' });
    }
    setShowTenantModal(true);
  };

  const handleAssignTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tenantForm.id) {
        // Edit existing
        await axios.put(`/api/users/${tenantForm.id}`, {
          fullName: tenantForm.name,
          phone: tenantForm.phone,
          password: tenantForm.password
        });
      } else {
        // Create new
        await axios.post('/api/users', {
          fullName: tenantForm.name,
          phone: tenantForm.phone,
          password: tenantForm.password,
          roomId: selectedRoom?.id
        });
      }
      fetchData();
    } catch (error) {
      console.error(error);
      alert('Có lỗi xảy ra khi cập nhật tài khoản!');
    }
    setShowTenantModal(false);
  };

  const sendReminder = (room: string) => {
    alert(`Đã gửi thông báo Zalo/SMS nhắc nợ cho phòng ${room}!`);
  };

  const handleUtilityChange = (roomId: string, field: string, value: number) => {
    setRooms(rooms.map(r => r.id === roomId ? { ...r, [field]: value } : r));
  };

  const handleSaveAllUtilities = async () => {
    setLoading(true);
    try {
      const promises = rooms.filter(r => r.status === 'OCCUPIED').map(r => 
        axios.post(`/api/rooms/${r.id}/utilities`, {
          month: utilityMonth,
          year: utilityYear,
          powerNumber: r.elecCurr || 0,
          waterNumber: r.waterCurr || 0
        }).catch(err => console.error(err))
      );
      await Promise.all(promises);
      alert(`Đã lưu chỉ số điện nước tháng ${utilityMonth}/${utilityYear} thành công!`);
      fetchData();
    } catch (error) {
      alert('Có lỗi xảy ra khi lưu chỉ số điện nước!');
    } finally {
      setLoading(false);
    }
  };

  const normalizeExcelHeader = (key: string) =>
    key
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  const handleDownloadUtilityTemplate = () => {
    const occupied = rooms.filter((r) => r.status === 'OCCUPIED');
    const targetRooms = occupied.length > 0 ? occupied : rooms;

    const rows = targetRooms.map((r) => {
      const elecOld = Number(r.elecCurr ?? r.elecPrev ?? 0);
      const waterOld = Number(r.waterCurr ?? r.waterPrev ?? 0);
      return {
        'Số phòng': r.roomNumber,
        'Khách thuê': r.tenant || '',
        'Điện cũ (kWh)': elecOld,
        'Điện mới (kWh)': elecOld + 50,
        'Nước cũ (m3)': waterOld,
        'Nước mới (m3)': waterOld + 5,
        'Tháng': utilityMonth,
        'Năm': utilityYear,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 24 },
      { wch: 15 },
      { wch: 15 },
      { wch: 14 },
      { wch: 14 },
      { wch: 8 },
      { wch: 8 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ChotDienNuoc');
    XLSX.writeFile(workbook, `mau-chot-dien-nuoc-T${utilityMonth}-${utilityYear}.xlsx`);
  };

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        alert('File Excel không có sheet dữ liệu nào.');
        return;
      }
      const sheet = workbook.Sheets[firstSheetName];
      if (!sheet) return;

      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      if (rawRows.length === 0) {
        alert('File Excel đang trống, không có dòng dữ liệu nào.');
        return;
      }

      const roomMap = new Map<string, any>();
      for (const r of rooms) {
        roomMap.set(String(r.roomNumber).trim().toLowerCase(), r);
      }

      const parsedRows = rawRows.map((raw, idx) => {
        const mapped: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(raw)) {
          mapped[normalizeExcelHeader(k)] = v;
        }

        const rawRoom = String(
          mapped.sophong ?? mapped.phong ?? mapped.roomnumber ?? mapped.room ?? ''
        ).trim();
        const normalizedRoom = rawRoom.replace(/^(phong|p\.?)\s*/i, '').trim().toLowerCase();
        const matchedRoom = roomMap.get(normalizedRoom);

        const powerVal = Number(
          mapped.dienmoi ?? mapped.dienmoikwh ?? mapped.chisodien ?? mapped.powernumber ?? mapped.dien
        );
        const waterVal = Number(
          mapped.nuocmoi ?? mapped.nuocmoim3 ?? mapped.chisonuoc ?? mapped.waternumber ?? mapped.nuoc
        );
        const rowMonthRaw = Number(mapped.thang ?? mapped.month);
        const rowYearRaw = Number(mapped.nam ?? mapped.year);
        const rowMonth = Number.isInteger(rowMonthRaw) && rowMonthRaw >= 1 && rowMonthRaw <= 12 ? rowMonthRaw : utilityMonth;
        const rowYear = Number.isInteger(rowYearRaw) && rowYearRaw >= 2000 ? rowYearRaw : utilityYear;

        const elecOld = matchedRoom ? Number(matchedRoom.elecCurr ?? matchedRoom.elecPrev ?? 0) : 0;
        const waterOld = matchedRoom ? Number(matchedRoom.waterCurr ?? matchedRoom.waterPrev ?? 0) : 0;

        let valid = true;
        let message = 'Sẵn sàng nhập';

        if (!matchedRoom) {
          valid = false;
          message = `Không tìm thấy phòng "${rawRoom || '(trống)'}" của bạn`;
        } else if (!Number.isFinite(powerVal) || powerVal < 0 || !Number.isFinite(waterVal) || waterVal < 0) {
          valid = false;
          message = 'Chỉ số điện/nước mới không hợp lệ';
        } else if (powerVal < elecOld || waterVal < waterOld) {
          message = `Cảnh báo: Chỉ số mới nhỏ hơn số cũ (${elecOld} / ${waterOld})`;
        }

        return {
          rowNumber: idx + 2,
          roomNumber: matchedRoom ? matchedRoom.roomNumber : rawRoom || '(Trống)',
          tenantName: matchedRoom?.tenant || '',
          elecPrev: elecOld,
          powerNumber: Number.isFinite(powerVal) ? powerVal : 0,
          waterPrev: waterOld,
          waterNumber: Number.isFinite(waterVal) ? waterVal : 0,
          month: rowMonth,
          year: rowYear,
          valid,
          message,
        };
      });

      // Fill matched values immediately into table for visual preview
      setRooms((prev) =>
        prev.map((r) => {
          const match = parsedRows.find(
            (p) => p.valid && p.roomNumber.toLowerCase() === String(r.roomNumber).toLowerCase()
          );
          if (!match) return r;
          return {
            ...r,
            elecPrev: r.elecCurr ?? r.elecPrev ?? 0,
            waterPrev: r.waterCurr ?? r.waterPrev ?? 0,
            elecCurr: match.powerNumber,
            waterCurr: match.waterNumber,
          };
        })
      );

      setExcelFileName(file.name);
      setExcelPreviewRows(parsedRows);
    } catch (err) {
      console.error(err);
      alert('Không đọc được file Excel. Vui lòng kiểm tra đúng định dạng .xlsx, .xls hoặc .csv.');
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!excelPreviewRows) return;
    const validRows = excelPreviewRows.filter((r) => r.valid);
    if (validRows.length === 0) {
      alert('Không có dòng dữ liệu hợp lệ nào để lưu.');
      return;
    }

    setExcelSaving(true);
    try {
      const res = await axios.post('/api/rooms/utilities/bulk-import', {
        month: utilityMonth,
        year: utilityYear,
        readings: validRows.map((r) => ({
          roomNumber: r.roomNumber,
          powerNumber: r.powerNumber,
          waterNumber: r.waterNumber,
          month: r.month,
          year: r.year,
        })),
      });
      alert(
        `Đã nhập thành công ${res.data?.importedCount ?? validRows.length} phòng từ Excel!` +
          (res.data?.failedCount > 0 ? ` (${res.data.failedCount} dòng lỗi)` : '')
      );
      setExcelPreviewRows(null);
      setExcelFileName('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Lỗi khi lưu dữ liệu Excel vào hệ thống.');
    } finally {
      setExcelSaving(false);
    }
  };

  const handleBulkGenerateInvoices = async () => {
    if (!confirm('Bạn có chắc chắn muốn chốt hóa đơn hàng loạt cho tất cả các phòng đang thuê không? Hệ thống sẽ tự động lấy chỉ số điện/nước mới nhất để tính tiền.')) return;
    setLoading(true);
    try {
      const res = await axios.post('/api/invoices/bulk-generate');
      alert(`Đã tạo thành công ${res.data.count} hóa đơn!`);
      fetchData();
    } catch (error) {
      alert('Có lỗi xảy ra khi tạo hóa đơn hàng loạt!');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa hóa đơn này?')) return;
    try {
      await axios.delete(`/api/invoices/${id}`);
      fetchData();
      alert('Xóa hóa đơn thành công!');
    } catch (err) {
      alert('Lỗi khi xóa hóa đơn!');
    }
  };

  const calcInvoiceTotal = (form: typeof invoiceForm) => {
    const room = Number(form.roomPrice || 0);
    const elec = Number(form.elecUsage || 0) * Number(form.elecPrice || 3500);
    const water = Number(form.waterUsage || 0) * Number(form.waterPrice || 20000);
    const other = Number(form.otherCosts || 0);
    return Math.max(0, Math.round(room + elec + water + other));
  };

  const updateInvoiceField = (field: string, value: string) => {
    setInvoiceForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field !== 'amount') {
        next.amount = calcInvoiceTotal(next).toString();
      }
      return next;
    });
  };

  const openCreateInvoice = () => {
    const occupied = rooms.filter((r) => r.status === 'OCCUPIED' && r.userId);
    const firstRoom = occupied[0];
    const now = new Date();
    const due = new Date(now.getFullYear(), now.getMonth(), 5);
    if (due < now) due.setMonth(due.getMonth() + 1);
    const dueStr = due.toISOString().split('T')[0] || '';

    const roomPrice = firstRoom ? Number(firstRoom.price || 0) : 0;
    const elecUsage = firstRoom
      ? Math.max(0, Number(firstRoom.elecCurr || 0) - Number(firstRoom.elecPrev || 0))
      : 0;
    const waterUsage = firstRoom
      ? Math.max(0, Number(firstRoom.waterCurr || 0) - Number(firstRoom.waterPrev || 0))
      : 0;

    const nextForm = {
      id: '',
      userId: firstRoom?.userId || '',
      title: firstRoom
        ? `Tiền phòng tháng ${now.getMonth() + 1}/${now.getFullYear()} - P.${firstRoom.roomNumber}`
        : `Tiền phòng tháng ${now.getMonth() + 1}/${now.getFullYear()}`,
      roomPrice: roomPrice.toString(),
      elecUsage: elecUsage.toString(),
      elecPrice: '3500',
      waterUsage: waterUsage.toString(),
      waterPrice: '20000',
      otherCosts: '0',
      amount: '0',
      dueDate: dueStr,
      status: 'PENDING',
    };
    nextForm.amount = calcInvoiceTotal(nextForm).toString();
    setInvoiceForm(nextForm);
    setShowEditInvoiceModal(true);
  };

  const openEditInvoice = (inv: any) => {
    const parseDate = (dString: string) => {
      if (!dString) return '';
      const parts = dString.split('/');
      if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      return dString;
    };

    const elecPrice = Number(inv.elecPrice || 3500);
    const waterPrice = Number(inv.waterPrice || 20000);
    const elecUsage = Number(inv.elecUsage || 0);
    const waterUsage = Number(inv.waterUsage || 0);
    const otherCosts = Number(inv.otherCosts || 0);
    const rawRoomPrice = Number(inv.roomPrice || 0);
    const fallbackRoomPrice =
      rawRoomPrice > 0
        ? rawRoomPrice
        : elecUsage * elecPrice + waterUsage * waterPrice + otherCosts === 0
          ? Number(inv.amount || 0)
          : 0;

    setInvoiceForm({
      id: inv.id,
      userId: inv.userId || '',
      title: inv.title || '',
      roomPrice: fallbackRoomPrice.toString(),
      elecUsage: elecUsage.toString(),
      elecPrice: elecPrice.toString(),
      waterUsage: waterUsage.toString(),
      waterPrice: waterPrice.toString(),
      otherCosts: otherCosts.toString(),
      amount: Number(inv.amount || 0).toString(),
      dueDate: inv.dueDate?.includes('/') ? parseDate(inv.dueDate) : (inv.dueDate?.split('T')[0] || ''),
      status: inv.status || 'PENDING',
    });
    setShowEditInvoiceModal(true);
  };

  // KPI calculations
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(r => r.status === 'OCCUPIED').length;
  const collectedMoney = invoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + i.amount, 0);
  const pendingMoney = invoices.filter(i => i.status === 'PENDING').reduce((sum, i) => sum + i.amount, 0);

  const pendingCheckOuts = contracts.filter(c => c.checkOutRequest?.status === 'PENDING');
  const pendingExtensions = contracts.filter(c => c.extensionStatus === 'PENDING');
  const allCheckOutContracts = contracts.filter(c => Boolean(c.checkOutRequest));

  const openExtendModal = (c: any) => {
    setExtendForm({
      contractId: c.id,
      room: c.room,
      tenant: c.tenant,
      currentEndDate: c.endDate,
      months: String(c.pendingExtensionMonths || 6),
      newEndDate: '',
      newPrice: c.price ? String(c.price) : '',
    });
    setShowExtendContractModal(true);
  };

  const handleQuickRejectCheckOut = async (requestId: string, roomNumber: string) => {
    if (!confirm(`Từ chối yêu cầu trả phòng của P.${roomNumber}?`)) return;
    try {
      await axios.post(`/api/contracts/check-out/${requestId}/process`, {
        isApproved: false,
      });
      fetchData();
      alert('Đã từ chối yêu cầu trả phòng.');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Không thể từ chối yêu cầu.');
    }
  };

  const handleProcessExtensionRequest = async (c: any, isApproved: boolean) => {
    try {
      await axios.post(`/api/contracts/${c.id}/extend`, {
        isApproved,
        months: c.pendingExtensionMonths || 6,
      });
      fetchData();
      alert(
        isApproved
          ? `Đã duyệt gia hạn hợp đồng P.${c.room} thêm ${c.pendingExtensionMonths || 6} tháng!`
          : `Đã từ chối yêu cầu gia hạn của P.${c.room}.`
      );
    } catch (err: any) {
      alert(err.response?.data?.error || 'Không thể xử lý yêu cầu gia hạn.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="ml-64 flex-1 p-8">
        <header className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {activeTab === 'overview' && 'Tổng quan & Báo cáo'}
              {activeTab === 'rooms' && 'Quản lý phòng trọ'}
              {activeTab === 'utilities' && 'Tính điện nước'}
              {activeTab === 'invoices' && 'Thu tiền & Hóa đơn'}
              {activeTab === 'contracts' && 'Hợp đồng thuê'}
              {activeTab === 'issues' && 'Sự cố cần xử lý'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">Chào mừng quay trở lại, Admin!</p>
          </div>
          <button onClick={fetchData} className="flex items-center text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-lg font-medium transition-colors">
            <RefreshCw size={18} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </header>

        {/* Global Alert for Pending Check-out / Extension Requests */}
        {(pendingCheckOuts.length > 0 || pendingExtensions.length > 0) && activeTab !== 'contracts' && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 text-sm text-amber-900">
              <BellRing className="text-amber-600 flex-shrink-0" size={20} />
              <span>
                Đang có{' '}
                {pendingCheckOuts.length > 0 && (
                  <strong>{pendingCheckOuts.length} yêu cầu trả phòng</strong>
                )}
                {pendingCheckOuts.length > 0 && pendingExtensions.length > 0 && ' và '}
                {pendingExtensions.length > 0 && (
                  <strong>{pendingExtensions.length} yêu cầu gia hạn phòng</strong>
                )}{' '}
                chờ bạn duyệt.
              </span>
            </div>
            <button
              onClick={() => setActiveTab('contracts')}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
            >
              Xem & Duyệt ngay
            </button>
          </div>
        )}

        {/* 1. TỔNG QUAN & BÁO CÁO */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <KPICard title="Tổng thu tháng này" value={`${collectedMoney.toLocaleString()} ₫`} icon={TrendingUp} badgeType="success" subtitle="+15% so với tháng trước" />
              <KPICard title="Dự kiến thu thêm / Nợ" value={`${pendingMoney.toLocaleString()} ₫`} icon={AlertCircle} badgeType="danger" subtitle={`${invoices.filter(i => i.status==='PENDING').length} hóa đơn chưa đóng`} />
              <KPICard title="Lấp đầy phòng" value={`${Math.round((occupiedRooms/totalRooms)*100 || 0)}%`} icon={Home} badgeType="primary" subtitle={`${occupiedRooms}/${totalRooms} phòng có khách`} />
              <KPICard title="Chi phí vận hành" value="1,250,000 ₫" icon={Wallet} badgeType="default" subtitle="Bảo trì, rác, wifi..." />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Biểu đồ dòng tiền (Giả lập bằng UI stat) */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold text-slate-800">Báo cáo Lãi Ròng</h3>
                  <button className="text-sm font-medium text-slate-500 flex items-center bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200"><Filter size={14} className="mr-1"/> Khu A</button>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                    <span className="text-emerald-700 font-semibold">Tổng doanh thu</span>
                    <span className="font-bold text-emerald-700">{(collectedMoney + pendingMoney).toLocaleString()} ₫</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-rose-50 rounded-lg">
                    <span className="text-rose-700 font-semibold">Tổng chi phí</span>
                    <span className="font-bold text-rose-700">1,250,000 ₫</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-indigo-600 rounded-lg text-white">
                    <span className="font-bold text-lg">LỢI NHUẬN RÒNG</span>
                    <span className="font-bold text-xl">{((collectedMoney + pendingMoney) - 1250000).toLocaleString()} ₫</span>
                  </div>
                </div>
              </div>

              {/* Tình trạng phòng nhanh */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Trạng thái Tòa nhà</h3>
                <div className="flex flex-col h-[200px] justify-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-1/3 text-sm font-semibold text-slate-600">Đang thuê ({occupiedRooms})</div>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{width: `${(occupiedRooms/totalRooms)*100}%`}}></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-1/3 text-sm font-semibold text-slate-600">Phòng trống ({totalRooms - occupiedRooms})</div>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-slate-300 rounded-full" style={{width: `${((totalRooms - occupiedRooms)/totalRooms)*100}%`}}></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-1/3 text-sm font-semibold text-slate-600">Bảo trì/Sửa (1)</div>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{width: `10%`}}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. QUẢN LÝ PHÒNG */}
        {activeTab === 'rooms' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-6 border-b border-slate-100 flex flex-wrap gap-4 justify-between items-center bg-slate-50/50 rounded-t-xl">
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">Đang thuê ({occupiedRooms})</span>
                <span className="px-3 py-1 bg-slate-200 text-slate-600 text-xs font-bold rounded-md">Trống ({totalRooms - occupiedRooms - 1})</span>
                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md">Đang sửa (1)</span>
              </div>
              <button onClick={() => openRoomModal()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center font-medium transition-colors shadow-sm shadow-indigo-200">
                <Plus size={18} className="mr-2" /> Thêm phòng mới
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr className="text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
                    <th className="px-6 py-4">Mã / Số phòng</th>
                    <th className="px-6 py-4">Giá thuê</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4">Khách thuê</th>
                    <th className="px-6 py-4 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map((room) => (
                    <tr key={room.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-bold text-slate-700">P.{room.roomNumber}</td>
                      <td className="px-6 py-4 font-medium text-indigo-600">{Number(room.price).toLocaleString()} ₫</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold flex w-max items-center 
                          ${room.status === 'AVAILABLE' ? 'bg-slate-100 text-slate-500' : 
                            room.status === 'OCCUPIED' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                          {room.status === 'AVAILABLE' && 'Trống'}
                          {room.status === 'OCCUPIED' && 'Đang thuê'}
                          {room.status === 'MAINTENANCE' && 'Đang sửa chữa'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {room.status === 'OCCUPIED' ? (
                          <div onClick={() => openTenantModal(room, true)} className="cursor-pointer hover:bg-slate-100 p-2 -ml-2 rounded-lg transition-colors inline-block">
                            <p className="text-sm font-semibold text-slate-800 flex items-center">{room.tenant} <Edit size={14} className="ml-2 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" /></p>
                            <p className="text-xs text-slate-500">{room.phone}</p>
                          </div>
                        ) : room.status === 'AVAILABLE' ? (
                          <button onClick={() => openTenantModal(room, false)} className="text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center transition-colors border border-indigo-100">
                            <UserPlus size={16} className="mr-1" /> Thêm khách & Tạo TK
                          </button>
                        ) : <span className="text-slate-400 text-sm italic">-</span>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => openRoomModal(room)} className="text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition-colors" title="Sửa thông tin"><Edit size={18} /></button>
                          <button onClick={() => handleDeleteRoom(room.id)} className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition-colors" title="Xóa phòng"><Trash2 size={18} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. TÍNH ĐIỆN NƯỚC */}
        {activeTab === 'utilities' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden">
            <div className="p-6 bg-indigo-50/50 border-b border-indigo-100 flex flex-wrap gap-4 justify-between items-center">
              <div>
                <h3 className="font-bold text-indigo-900 flex items-center">
                  <Calculator className="mr-2" size={20}/> Chốt chỉ số Điện / Nước tháng {utilityMonth}/{utilityYear}
                </h3>
                <p className="text-sm text-indigo-700 mt-1">
                  Nhập trực tiếp trên bảng hoặc tải file Excel mẫu điền sẵn để nhập hàng loạt.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                  <span>Kỳ:</span>
                  <select
                    value={utilityMonth}
                    onChange={(e) => setUtilityMonth(Number(e.target.value))}
                    className="bg-transparent outline-none font-bold text-indigo-700"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                      <option key={m} value={m}>T{m}</option>
                    ))}
                  </select>
                  <span>/</span>
                  <input
                    type="number"
                    min={2020}
                    max={2100}
                    value={utilityYear}
                    onChange={(e) => setUtilityYear(Number(e.target.value) || new Date().getFullYear())}
                    className="w-14 bg-transparent outline-none font-bold text-indigo-700 text-center"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleDownloadUtilityTemplate}
                  className="bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors flex items-center text-xs sm:text-sm"
                >
                  <Download size={16} className="mr-1.5" /> Tải mẫu Excel
                </button>

                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => excelInputRef.current?.click()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors flex items-center text-xs sm:text-sm"
                >
                  <Upload size={16} className="mr-1.5" /> Nhập từ Excel
                </button>

                <button
                  onClick={handleSaveAllUtilities}
                  disabled={loading}
                  className="bg-indigo-600 text-white font-bold py-2 px-5 rounded-lg shadow-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 text-xs sm:text-sm"
                >
                  Lưu tất cả chỉ số
                </button>
              </div>
            </div>

            {/* Excel Import Preview Panel */}
            {excelPreviewRows && (
              <div className="m-4 p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-emerald-900">
                    <FileSpreadsheet className="text-emerald-600" size={20} />
                    <div>
                      <p className="font-bold">
                        Xem trước dữ liệu từ file: <span className="font-mono">{excelFileName}</span>
                      </p>
                      <p className="text-xs text-emerald-700">
                        Hợp lệ: <strong>{excelPreviewRows.filter((r) => r.valid).length}</strong> dòng • Lỗi/Không khớp:{' '}
                        <strong className="text-rose-600">{excelPreviewRows.filter((r) => !r.valid).length}</strong> dòng
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExcelPreviewRows(null);
                        setExcelFileName('');
                        fetchData();
                      }}
                      className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="button"
                      disabled={excelSaving || excelPreviewRows.filter((r) => r.valid).length === 0}
                      onClick={handleConfirmExcelImport}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm"
                    >
                      {excelSaving ? 'Đang lưu...' : 'Xác nhận lưu từ Excel vào CSDL'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto bg-white rounded-lg border border-emerald-100">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">Dòng</th>
                        <th className="px-3 py-2">Phòng</th>
                        <th className="px-3 py-2 text-right">Điện mới (kWh)</th>
                        <th className="px-3 py-2 text-right">Nước mới (m³)</th>
                        <th className="px-3 py-2 text-center">Kỳ</th>
                        <th className="px-3 py-2">Trạng thái kiểm tra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {excelPreviewRows.map((row, idx) => (
                        <tr key={idx} className={row.valid ? '' : 'bg-rose-50/70'}>
                          <td className="px-3 py-2 font-mono text-slate-500">{row.rowNumber}</td>
                          <td className="px-3 py-2 font-bold text-slate-800">P.{row.roomNumber}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.powerNumber}</td>
                          <td className="px-3 py-2 text-right font-mono">{row.waterNumber}</td>
                          <td className="px-3 py-2 text-center">T{row.month}/{row.year}</td>
                          <td className={`px-3 py-2 font-semibold ${row.valid ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {row.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 text-xs uppercase font-bold text-center">
                    <th className="px-4 py-3 border border-slate-200 text-left">Phòng</th>
                    <th className="px-4 py-3 border border-slate-200 text-amber-600 bg-amber-50" colSpan={3}><Zap size={14} className="inline mr-1"/> Điện (kWh) - 3.500đ</th>
                    <th className="px-4 py-3 border border-slate-200 text-cyan-600 bg-cyan-50" colSpan={3}><Droplets size={14} className="inline mr-1"/> Nước (m3) - 20.000đ</th>
                  </tr>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-semibold text-center">
                    <th className="border border-slate-200"></th>
                    <th className="px-2 py-2 border border-slate-200">Số Cũ</th>
                    <th className="px-2 py-2 border border-slate-200">Số Mới</th>
                    <th className="px-2 py-2 border border-slate-200 text-indigo-600">Sử dụng</th>
                    <th className="px-2 py-2 border border-slate-200">Số Cũ</th>
                    <th className="px-2 py-2 border border-slate-200">Số Mới</th>
                    <th className="px-2 py-2 border border-slate-200 text-indigo-600">Sử dụng</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.filter(r => r.status === 'OCCUPIED').map(room => (
                    <tr key={room.id} className="text-center hover:bg-slate-50">
                      <td className="px-4 py-3 border border-slate-200 font-bold text-slate-800 text-left">P.{room.roomNumber}</td>
                      <td className="px-2 py-2 border border-slate-200 font-mono text-slate-500">{room.elecPrev || 0}</td>
                      <td className="px-2 py-2 border border-slate-200">
                        <input type="number" value={room.elecCurr || 0} onChange={e => handleUtilityChange(room.id, 'elecCurr', Number(e.target.value))} className="w-20 px-2 py-1 border border-amber-200 rounded text-center focus:ring-2 focus:ring-amber-500 outline-none" />
                      </td>
                      <td className="px-2 py-2 border border-slate-200 font-bold text-amber-600">{(room.elecCurr || 0) - (room.elecPrev || 0)}</td>
                      
                      <td className="px-2 py-2 border border-slate-200 font-mono text-slate-500">{room.waterPrev || 0}</td>
                      <td className="px-2 py-2 border border-slate-200">
                        <input type="number" value={room.waterCurr || 0} onChange={e => handleUtilityChange(room.id, 'waterCurr', Number(e.target.value))} className="w-20 px-2 py-1 border border-cyan-200 rounded text-center focus:ring-2 focus:ring-cyan-500 outline-none" />
                      </td>
                      <td className="px-2 py-2 border border-slate-200 font-bold text-cyan-600">{(room.waterCurr || 0) - (room.waterPrev || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. THU TIỀN VÀ HÓA ĐƠN */}
        {activeTab === 'invoices' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-6 border-b border-slate-100 flex flex-wrap gap-4 justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Quản lý thu tiền</h3>
                <p className="text-sm text-slate-500">Tạo bảng kê chi tiết cho từng phòng và gửi hóa đơn cho khách.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={openCreateInvoice}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg flex items-center font-bold transition-colors shadow-sm text-sm"
                >
                  <Plus size={18} className="mr-1.5" /> Lập hóa đơn lẻ
                </button>
                <button onClick={handleBulkGenerateInvoices} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg flex items-center font-bold transition-colors shadow-sm disabled:opacity-50 text-sm">
                  <ReceiptText size={18} className="mr-2" /> {loading ? 'Đang tạo...' : 'Chốt hóa đơn Hàng Loạt'}
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr className="text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
                    <th className="px-6 py-4">Phòng / Khách</th>
                    <th className="px-6 py-4">Tổng tiền (Phòng+Đ+N+DV)</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4">Hạn nộp</th>
                    <th className="px-6 py-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-800">P.{inv.room}</p>
                          <span className="text-[11px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                            #INV-{String(inv.id).substring(0, 6).toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium">{inv.tenant}</p>
                        <p className="text-[11px] text-slate-400">{inv.title}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-800">{inv.amount.toLocaleString()} ₫</p>
                        <p className="text-[11px] text-slate-400">
                          Điện {inv.elecUsage || 0} kWh • Nước {inv.waterUsage || 0} m³
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold flex w-max items-center ${inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'}`}>
                          {inv.status === 'PAID' ? <CheckCircle size={14} className="mr-1"/> : <AlertCircle size={14} className="mr-1"/>}
                          {inv.status === 'PAID' ? 'Đã thu' : 'Chưa thu'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-mono">{inv.dueDate}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end">
                          {inv.status !== 'PAID' && (
                            <>
                              <button onClick={() => sendReminder(inv.room)} className="bg-amber-100 hover:bg-amber-200 text-amber-700 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center border border-amber-200" title="Gửi Zalo/SMS nhắc nợ">
                                <BellRing size={14} className="mr-1" /> Nhắc nợ
                              </button>
                              <button onClick={() => simulateWebhook(inv.id, inv.amount)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center border border-slate-200">
                                Xác nhận thu tay
                              </button>
                            </>
                          )}
                          <button onClick={() => setSelectedInvoice(inv)} className="text-indigo-600 bg-indigo-50 hover:bg-indigo-100 p-1.5 rounded-md" title="Xem phiếu & Mã QR"><QrCode size={16} /></button>
                          <button onClick={() => setSelectedInvoice(inv)} className="text-slate-600 bg-slate-100 hover:bg-slate-200 p-1.5 rounded-md" title="Xem chi tiết"><Eye size={16} /></button>
                          <button onClick={() => openEditInvoice(inv)} className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-1.5 rounded-md" title="Sửa"><Edit size={16} /></button>
                          <button onClick={() => handleDeleteInvoice(inv.id)} className="text-red-600 bg-red-50 hover:bg-red-100 p-1.5 rounded-md" title="Xóa"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. HỢP ĐỒNG THUÊ & YÊU CẦU TRẢ PHÒNG / GIA HẠN */}
        {activeTab === 'contracts' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Panel: Yêu cầu Trả phòng & Gia hạn từ Khách thuê */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Yêu cầu trả phòng (Check-out) */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/60">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">Yêu cầu Trả phòng (Check-out)</h3>
                    <p className="text-xs text-slate-500">Duyệt quyết toán hoàn cọc hoặc từ chối yêu cầu.</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                    {pendingCheckOuts.length} chờ duyệt
                  </span>
                </div>
                <div className="p-4 space-y-3 max-h-72 overflow-y-auto">
                  {allCheckOutContracts.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-6">Chưa có yêu cầu trả phòng nào.</p>
                  ) : (
                    allCheckOutContracts.map((c) => {
                      const req = c.checkOutRequest;
                      return (
                        <div key={req.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-slate-800">P.{c.room}</span>
                              <span className="text-xs text-slate-500 ml-2">— {c.tenant}</span>
                            </div>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                req.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-700'
                                  : req.status === 'COMPLETED'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {req.status === 'PENDING'
                                ? 'Chờ duyệt'
                                : req.status === 'COMPLETED'
                                  ? 'Đã duyệt & hoàn cọc'
                                  : 'Đã từ chối'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 space-y-0.5">
                            <p>Ngày dự kiến đi: <strong>{new Date(req.moveOutDate).toLocaleDateString('vi-VN')}</strong></p>
                            <p>STK nhận cọc: <strong className="font-mono">{req.bankAccount || '—'}</strong></p>
                            {req.reason && <p>Lý do: {req.reason}</p>}
                            {req.status === 'COMPLETED' && (
                              <p className="text-emerald-700 font-semibold">
                                Hoàn cọc: {Number(req.refundAmount || 0).toLocaleString('vi-VN')} ₫ (Khấu trừ: {Number(req.deductions || 0).toLocaleString('vi-VN')} ₫)
                              </p>
                            )}
                          </div>
                          {req.status === 'PENDING' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => {
                                  setSelectedContract(c);
                                  setSelectedCheckOutRequest(req);
                                }}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                              >
                                Duyệt & Quyết toán cọc
                              </button>
                              <button
                                onClick={() => handleQuickRejectCheckOut(req.id, c.room)}
                                className="bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Yêu cầu gia hạn phòng */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/60">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">Yêu cầu Gia hạn phòng</h3>
                    <p className="text-xs text-slate-500">Yêu cầu xin ở tiếp từ khách thuê hoặc gia hạn trực tiếp ở bảng dưới.</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    {pendingExtensions.length} chờ duyệt
                  </span>
                </div>
                <div className="p-4 space-y-3 max-h-72 overflow-y-auto">
                  {pendingExtensions.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-6">
                      Chưa có yêu cầu gia hạn nào từ khách thuê. Bạn vẫn có thể bấm nút &ldquo;Gia hạn&rdquo; ở bảng hợp đồng bên dưới.
                    </p>
                  ) : (
                    pendingExtensions.map((c) => (
                      <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-slate-800">P.{c.room}</span>
                            <span className="text-xs text-slate-500 ml-2">— {c.tenant}</span>
                          </div>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
                            Xin thêm {c.pendingExtensionMonths || 6} tháng
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          <p>Hạn hợp đồng hiện tại: <strong>{c.endDate}</strong></p>
                          {c.pendingExtensionNote && <p>Ghi chú: {c.pendingExtensionNote}</p>}
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => handleProcessExtensionRequest(c, true)}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                          >
                            Duyệt gia hạn +{c.pendingExtensionMonths || 6} tháng
                          </button>
                          <button
                            onClick={() => openExtendModal(c)}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                          >
                            Tùy chỉnh
                          </button>
                          <button
                            onClick={() => handleProcessExtensionRequest(c, false)}
                            className="bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold py-2 px-3 rounded-lg transition-colors"
                          >
                            Từ chối
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-800 text-lg flex items-center"><FileSignature className="mr-2 text-indigo-600"/> Quản lý hợp đồng</h3>
                <button 
                  onClick={() => {
                    setContractForm({ id: '', room: '', tenant: '', idCard: '', phone: '', price: '', deposit: '', startDate: '', endDate: '', equipments: '' });
                    setShowCreateContractModal(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center font-medium transition-colors"
                >
                  <Plus size={18} className="mr-2" /> Tạo hợp đồng mới
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
                      <th className="px-6 py-4">Phòng</th>
                      <th className="px-6 py-4">Khách thuê</th>
                      <th className="px-6 py-4">Từ ngày</th>
                      <th className="px-6 py-4">Đến ngày</th>
                      <th className="px-6 py-4">Tình trạng</th>
                      <th className="px-6 py-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contracts.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-bold text-slate-800">P.{c.room}</td>
                        <td className="px-6 py-4 font-medium text-slate-700">{c.tenant}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{c.startDate}</td>
                        <td className="px-6 py-4 text-sm text-slate-500 font-bold">{c.endDate}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            c.status === 'TERMINATED'
                              ? 'bg-slate-200 text-slate-600'
                              : c.status === 'WARNING'
                                ? 'bg-amber-100 text-amber-700 animate-pulse'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {c.status === 'TERMINATED'
                              ? 'Đã thanh lý'
                              : c.status === 'WARNING'
                                ? 'Sắp hết hạn (< 30 ngày)'
                                : 'Đang hiệu lực'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          {c.status !== 'TERMINATED' && (
                            <button
                              onClick={() => openExtendModal(c)}
                              className="text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 text-xs font-bold rounded-lg mr-2"
                            >
                              Gia hạn
                            </button>
                          )}
                          {c.checkOutRequest && c.checkOutRequest.status === 'PENDING' && (
                            <button 
                              onClick={() => {
                                setSelectedContract(c);
                                setSelectedCheckOutRequest(c.checkOutRequest);
                              }}
                              className="text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1 text-xs font-bold rounded-lg mr-2"
                            >
                              Duyệt Check-out
                            </button>
                          )}
                          <button 
                            onClick={() => setSelectedContract({...c, price: c.price || 3500000, deposit: c.deposit || 3500000, equipments: c.equipments || ['Điều hòa', 'Tủ lạnh']})}
                            className="text-slate-500 hover:text-slate-700"
                            title="Xem chi tiết"
                          >
                            <Eye size={18} />
                          </button>
                          <button onClick={() => openEditContract(c)} className="text-slate-500 hover:text-blue-600 ml-2" title="Sửa hợp đồng">
                            <Edit size={18} />
                          </button>
                          <button onClick={() => handleDeleteContract(c.id)} className="text-slate-500 hover:text-red-600 ml-2" title="Xóa hợp đồng">
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 6. SỰ CỐ BẢO TRÌ */}
        {activeTab === 'issues' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-lg flex items-center"><AlertCircle className="mr-2 text-indigo-600"/> Sự cố cần xử lý</h3>
            </div>
            <div className="overflow-x-auto p-4">
              {adminIssues.length === 0 ? (
                <div className="text-center py-8 text-slate-500">Chưa có yêu cầu sửa chữa nào.</div>
              ) : (
                <div className="space-y-4">
                  {adminIssues.map(issue => (
                    <div key={issue.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-bold text-slate-800">Phòng {issue.room?.roomNumber || 'N/A'}</span>
                          <span className={`text-xs px-2 py-1 rounded font-bold ${issue.isResolved ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                            {issue.isResolved ? 'Đã xử lý' : 'Chưa xử lý'}
                          </span>
                        </div>
                        <h4 className="font-semibold text-indigo-900">{issue.title}</h4>
                        <p className="text-sm text-slate-600 mt-1">{issue.description}</p>
                        {issue.imageUrl && (
                          <div className="mt-3">
                            <img src={issue.imageUrl} alt="Sự cố" className="h-24 w-auto rounded border border-slate-200 cursor-pointer object-cover" onClick={() => window.open(issue.imageUrl, '_blank')} />
                          </div>
                        )}
                        <p className="text-xs text-slate-400 mt-2">{new Date(issue.createdAt).toLocaleString('vi-VN')}</p>
                      </div>
                      {!issue.isResolved && (
                        <button 
                          onClick={async () => {
                            try {
                              await axios.put(`/api/issues/${issue.id}/resolve`);
                              fetchData();
                            } catch(e) { alert('Có lỗi xảy ra!'); }
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
                        >
                          Đánh dấu đã xử lý
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* ROOM MODAL */}
      {showRoomModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">{selectedRoom ? 'Chỉnh sửa phòng' : 'Thêm phòng mới'}</h3>
              <button onClick={() => setShowRoomModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
            </div>
            <form onSubmit={handleSaveRoom} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Số phòng</label>
                <input 
                  type="text" required value={roomForm.roomNumber} onChange={e => setRoomForm({...roomForm, roomNumber: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Giá thuê (VNĐ)</label>
                <input 
                  type="number" required value={roomForm.price} onChange={e => setRoomForm({...roomForm, price: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Trạng thái phòng</label>
                <select 
                  value={roomForm.status} onChange={e => setRoomForm({...roomForm, status: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="AVAILABLE">Trống</option>
                  <option value="OCCUPIED">Đang thuê</option>
                  <option value="MAINTENANCE">Đang sửa chữa</option>
                </select>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowRoomModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl">Lưu lại</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TENANT ASSIGN MODAL */}
      {showTenantModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">{tenantForm.id ? `Sửa tài khoản (P.${selectedRoom?.roomNumber})` : `Cấp tài khoản cho P.${selectedRoom?.roomNumber}`}</h3>
              <button onClick={() => setShowTenantModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
            </div>
            <form onSubmit={handleAssignTenant} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tên khách thuê</label>
                <input 
                  type="text" required value={tenantForm.name} onChange={e => setTenantForm({...tenantForm, name: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Số điện thoại (Tên đăng nhập)</label>
                <input 
                  type="tel" required value={tenantForm.phone} onChange={e => setTenantForm({...tenantForm, phone: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu {tenantForm.id ? '(Để trống nếu không đổi)' : ''}</label>
                <input 
                  type="text" required={!tenantForm.id} value={tenantForm.password} onChange={e => setTenantForm({...tenantForm, password: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" 
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowTenantModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl">{tenantForm.id ? 'Cập nhật' : 'Cấp & Cho thuê'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-w-xl w-full">
            <button 
              onClick={() => setSelectedInvoice(null)}
              className="absolute -top-3 -right-3 z-10 bg-white text-slate-500 hover:text-slate-800 p-1.5 rounded-full shadow-lg border border-slate-100 transition-colors"
            >
              <X size={20} />
            </button>
            <InvoiceDetail invoice={selectedInvoice} onRefresh={() => { fetchData(); setSelectedInvoice(null); }} />
          </div>
        </div>
      )}

      {/* Check Out Process Modal */}
      {selectedCheckOutRequest && selectedContract && (
        <CheckOutProcessModal 
          request={selectedCheckOutRequest} 
          contract={selectedContract}
          onClose={() => {
            setSelectedCheckOutRequest(null);
            setSelectedContract(null);
          }}
          onSuccess={fetchData}
        />
      )}

      {/* CREATE / EDIT CONTRACT MODAL */}
      {showCreateContractModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-in fade-in overflow-y-auto py-10">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-xl animate-in zoom-in-95 my-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">{contractForm.id ? 'Sửa hợp đồng' : 'Tạo hợp đồng mới'}</h3>
              <button onClick={() => setShowCreateContractModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
            </div>
            <form onSubmit={async (e) => { 
              e.preventDefault(); 
              try {
                if (contractForm.id) {
                  await axios.put(`/api/contracts/${contractForm.id}`, contractForm);
                  alert('Sửa hợp đồng thành công!'); 
                } else {
                  await axios.post('/api/contracts', contractForm);
                  alert('Tạo hợp đồng thành công!'); 
                }
                setShowCreateContractModal(false); 
                setContractForm({ id: '', room: '', tenant: '', idCard: '', phone: '', price: '', deposit: '', startDate: '', endDate: '', equipments: '' });
                fetchData();
              } catch(err) {
                alert('Có lỗi xảy ra khi lưu hợp đồng');
              }
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Số phòng</label>
                  <input type="text" required value={contractForm.room} onChange={e => setContractForm({...contractForm, room: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tên khách thuê</label>
                  <input type="text" required value={contractForm.tenant} onChange={e => setContractForm({...contractForm, tenant: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Số điện thoại</label>
                  <input type="text" required value={contractForm.phone} onChange={e => setContractForm({...contractForm, phone: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">CCCD / CMND</label>
                  <input type="text" required value={contractForm.idCard} onChange={e => setContractForm({...contractForm, idCard: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Giá thuê (VNĐ/tháng)</label>
                  <input type="number" required value={contractForm.price} onChange={e => setContractForm({...contractForm, price: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tiền cọc (VNĐ)</label>
                  <input type="number" required value={contractForm.deposit} onChange={e => setContractForm({...contractForm, deposit: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Từ ngày</label>
                  <input type="date" required value={contractForm.startDate} onChange={e => setContractForm({...contractForm, startDate: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Đến ngày</label>
                  <input type="date" required value={contractForm.endDate} onChange={e => setContractForm({...contractForm, endDate: e.target.value})} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Trang thiết bị bàn giao (cách nhau bởi dấu phẩy)</label>
                  <input type="text" value={contractForm.equipments} onChange={e => setContractForm({...contractForm, equipments: e.target.value})} placeholder="VD: Điều hòa, Tủ lạnh, Giường" className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowCreateContractModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl">Lưu & Tạo hợp đồng</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT INVOICE MODAL */}
      {showEditInvoiceModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-in fade-in overflow-y-auto py-8 px-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl animate-in zoom-in-95 my-auto">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-800">
                  {invoiceForm.id ? 'Chỉnh sửa phiếu báo tiền phòng' : 'Lập hóa đơn tiền phòng mới'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nhập chi tiết từng khoản mục, tổng tiền tự động cộng theo đơn giá.
                </p>
              </div>
              <button onClick={() => setShowEditInvoiceModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
            </div>
            <form onSubmit={async (e) => { 
              e.preventDefault(); 
              try {
                const payload = {
                  title: invoiceForm.title,
                  userId: invoiceForm.userId,
                  roomPrice: Number(invoiceForm.roomPrice || 0),
                  elecUsage: Number(invoiceForm.elecUsage || 0),
                  elecPrice: Number(invoiceForm.elecPrice || 3500),
                  waterUsage: Number(invoiceForm.waterUsage || 0),
                  waterPrice: Number(invoiceForm.waterPrice || 20000),
                  otherCosts: Number(invoiceForm.otherCosts || 0),
                  amount: Number(invoiceForm.amount || 0),
                  dueDate: invoiceForm.dueDate,
                  status: invoiceForm.status,
                };
                if (invoiceForm.id) {
                  await axios.put(`/api/invoices/${invoiceForm.id}`, payload);
                  alert('Cập nhật hóa đơn thành công!');
                  setShowEditInvoiceModal(false);
                  fetchData();
                } else {
                  if (!payload.userId) {
                    alert('Vui lòng chọn phòng / khách thuê!');
                    return;
                  }
                  const res = await axios.post('/api/invoices', payload);
                  setShowEditInvoiceModal(false);
                  fetchData();
                  if (res.data) {
                    setSelectedInvoice({
                      ...res.data,
                      dueDate: new Date(res.data.dueDate).toLocaleDateString('vi-VN'),
                      room: res.data.user?.contracts?.[0]?.room?.roomNumber || '—',
                      tenant: res.data.user?.fullName || 'Khách thuê',
                    });
                  }
                }
              } catch(err) {
                alert('Có lỗi xảy ra khi lưu hóa đơn');
              }
            }} className="space-y-4">
              {!invoiceForm.id && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng & Khách thuê</label>
                  <select
                    required
                    value={invoiceForm.userId}
                    onChange={(e) => {
                      const uid = e.target.value;
                      const r = rooms.find((item) => item.userId === uid);
                      const now = new Date();
                      const elecU = r ? Math.max(0, Number(r.elecCurr || 0) - Number(r.elecPrev || 0)) : 0;
                      const waterU = r ? Math.max(0, Number(r.waterCurr || 0) - Number(r.waterPrev || 0)) : 0;
                      setInvoiceForm((prev) => {
                        const next = {
                          ...prev,
                          userId: uid,
                          title: r
                            ? `Tiền phòng tháng ${now.getMonth() + 1}/${now.getFullYear()} - P.${r.roomNumber}`
                            : prev.title,
                          roomPrice: r ? String(r.price || 0) : prev.roomPrice,
                          elecUsage: String(elecU),
                          waterUsage: String(waterU),
                        };
                        next.amount = calcInvoiceTotal(next).toString();
                        return next;
                      });
                    }}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">-- Chọn phòng đang có khách thuê --</option>
                    {rooms
                      .filter((r) => r.status === 'OCCUPIED' && r.userId)
                      .map((r) => (
                        <option key={r.id} value={r.userId}>
                          Phòng {r.roomNumber} — {r.tenant} ({Number(r.price || 0).toLocaleString('vi-VN')} ₫)
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kỳ thu / Tiêu đề hóa đơn</label>
                <input
                  type="text"
                  required
                  value={invoiceForm.title}
                  onChange={e => setInvoiceForm({...invoiceForm, title: e.target.value})}
                  placeholder="VD: Tiền phòng tháng 12/2026 - P.101"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tiền thuê phòng (₫)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.roomPrice}
                      onChange={e => updateInvoiceField('roomPrice', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phí dịch vụ / Khác (₫)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.otherCosts}
                      onChange={e => updateInvoiceField('otherCosts', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Điện tiêu thụ (kWh)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.elecUsage}
                      onChange={e => updateInvoiceField('elecUsage', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Đơn giá điện (₫/kWh)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.elecPrice}
                      onChange={e => updateInvoiceField('elecPrice', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nước tiêu thụ (m³)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.waterUsage}
                      onChange={e => updateInvoiceField('waterUsage', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Đơn giá nước (₫/m³)</label>
                    <input
                      type="number"
                      min={0}
                      value={invoiceForm.waterPrice}
                      onChange={e => updateInvoiceField('waterPrice', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tổng cộng (VNĐ)</label>
                  <input
                    type="number"
                    required
                    value={invoiceForm.amount}
                    onChange={e => updateInvoiceField('amount', e.target.value)}
                    className="w-full px-3 py-2 border border-indigo-200 bg-indigo-50 text-indigo-800 font-extrabold rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hạn nộp</label>
                  <input
                    type="date"
                    required
                    value={invoiceForm.dueDate}
                    onChange={e => setInvoiceForm({...invoiceForm, dueDate: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trạng thái</label>
                  <select
                    value={invoiceForm.status}
                    onChange={e => setInvoiceForm({...invoiceForm, status: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="PENDING">Chưa thu</option>
                    <option value="PAID">Đã thu</option>
                    <option value="PARTIAL">Thu 1 phần</option>
                    <option value="OVERDUE">Quá hạn</option>
                  </select>
                </div>
              </div>

              {/* Live QR Preview in Create / Edit Invoice Modal */}
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 flex items-center gap-3">
                <div className="p-1.5 bg-white border border-indigo-100 rounded-lg shrink-0">
                  <PaymentQRCode
                    bankBin="970415"
                    accountNo="0123456789"
                    amount={Number(invoiceForm.amount || 0)}
                    addInfo={invoiceForm.id ? `PAY ${invoiceForm.id}` : `PAY ${invoiceForm.title || 'HOADON'}`}
                    alt="Xem trước mã QR hóa đơn"
                    className="w-20 h-20 object-contain"
                  />
                </div>
                <div className="text-xs text-slate-600 space-y-0.5">
                  <p className="font-bold text-indigo-800">Mã QR thanh toán kèm theo hóa đơn</p>
                  <p>Số tiền: <strong className="text-slate-800">{Number(invoiceForm.amount || 0).toLocaleString('vi-VN')} ₫</strong></p>
                  <p className="text-[11px] text-slate-500">
                    Sau khi lưu, phiếu hóa đơn sẽ tự động kèm mã QR VietQR & cổng VNPay Sandbox cho khách quét.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-2">
                <button type="button" onClick={() => setShowEditInvoiceModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm">
                  {invoiceForm.id ? 'Lưu thay đổi' : 'Tạo phiếu hóa đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXTEND CONTRACT MODAL */}
      {showExtendContractModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 animate-in fade-in p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-800">Gia hạn hợp đồng P.{extendForm.room}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khách thuê: <strong>{extendForm.tenant}</strong> • Hạn cũ: <strong>{extendForm.currentEndDate}</strong>
                </p>
              </div>
              <button onClick={() => setShowExtendContractModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={22} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await axios.post(`/api/contracts/${extendForm.contractId}/extend`, {
                    months: extendForm.newEndDate ? undefined : Number(extendForm.months || 6),
                    newEndDate: extendForm.newEndDate || undefined,
                    newPrice: extendForm.newPrice ? Number(extendForm.newPrice) : undefined,
                  });
                  setShowExtendContractModal(false);
                  fetchData();
                  alert('Gia hạn hợp đồng thành công!');
                } catch (err: any) {
                  alert(err.response?.data?.error || 'Có lỗi xảy ra khi gia hạn hợp đồng!');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Gia hạn thêm theo số tháng</label>
                <div className="grid grid-cols-4 gap-2">
                  {['1', '3', '6', '12'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setExtendForm({ ...extendForm, months: m, newEndDate: '' })}
                      className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                        !extendForm.newEndDate && extendForm.months === m
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      +{m} tháng
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hoặc chọn ngày hết hạn mới cụ thể (Tùy chọn)
                </label>
                <input
                  type="date"
                  value={extendForm.newEndDate}
                  onChange={(e) => setExtendForm({ ...extendForm, newEndDate: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giá thuê mới (VNĐ/tháng — giữ nguyên nếu không đổi)
                </label>
                <input
                  type="number"
                  min={0}
                  value={extendForm.newPrice}
                  onChange={(e) => setExtendForm({ ...extendForm, newPrice: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExtendContractModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm"
                >
                  Xác nhận gia hạn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONTRACT DETAIL MODAL */}
      {selectedContract && !selectedCheckOutRequest && (
        <ContractDetail 
          contract={selectedContract} 
          user={{ 
            name: selectedContract.tenant, 
            phone: selectedContract.user?.phone, 
            idCard: selectedContract.user?.idCard 
          }} 
          onClose={() => setSelectedContract(null)} 
        />
      )}
    </div>
  );
}
