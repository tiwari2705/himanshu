'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  LogOut,
  Plus,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  Calculator,
  Trash2,
  Layers,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Printer,
  RefreshCw,
  Sun,
  Moon,
  LayoutGrid,
  Search,
  Eye,
} from 'lucide-react';
import { calculateRunningFeet, calculateGst, FrameFormulaType } from '@/lib/calculations';
import { INDIAN_STATES, getDefaultHsnAndUom, openAndPrintTaxInvoice } from '@/lib/invoice-template';
import SearchableSelect from '@/components/SearchableSelect';

function ImsCubeLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 2L37 11.8L20 21.6L3 11.8L20 2Z" fill="#006EC4" />
      <path d="M2.2 13.4L19.2 23.2V42L2.2 32.2V13.4Z" fill="#FF1E6A" />
      <path d="M37.8 13.4L20.8 23.2V42L37.8 32.2V13.4Z" fill="#FFB800" />
    </svg>
  );
}


interface Product {
  id: string;
  name: string;
  frame_formula_type: FrameFormulaType;
  description: string | null;
}

interface MaterialVariant {
  id: string;
  category: 'COIL' | 'PIPE' | 'HINGES' | 'PAINT' | 'OTHER';
  name: string;
  base_unit: string;
  bom_weight_per_foot_grams: number;
  unit_cost_inr: number;
  current_stock: number;
}

export interface ItemMaterialComponent {
  id: string;
  materialVariantId: string;
  useItemDimensions: boolean;
  customLength: string;
  customBreadth: string;
  inputLengthFeet: string;
  inputWeightKg: string;
  quantityConsumed: string;
  rate: string;
  itemPrice: string;
  hsnCode: string;
  uom: string;
}

export interface ManufacturedItemState {
  id: string;
  productId: string;
  pieceCount: string;
  inputLength: string;
  inputBreadth: string;
  itemPrice: string;
  materials: ItemMaterialComponent[];
}

const createDefaultMaterial = (variantId: string = '', cat?: string, prodName?: string): ItemMaterialComponent => {
  const def = getDefaultHsnAndUom(cat, prodName);
  return {
    id: Math.random().toString(36).substring(2, 9),
    materialVariantId: variantId,
    useItemDimensions: true,
    customLength: '7',
    customBreadth: '3',
    inputLengthFeet: '',
    inputWeightKg: '',
    quantityConsumed: '',
    rate: '',
    itemPrice: '',
    hsnCode: def.hsn,
    uom: def.uom,
  };
};

const createDefaultItem = (prodId: string = '', variantId: string = '', cat?: string, prodName?: string): ManufacturedItemState => {
  return {
    id: Math.random().toString(36).substring(2, 9),
    productId: prodId,
    pieceCount: '1',
    inputLength: '7',
    inputBreadth: '3',
    itemPrice: '',
    materials: [createDefaultMaterial(variantId, cat, prodName)],
  };
};

interface BillItem {
  id: string;
  material_name: string;
  category: string;
  input_length: number | null;
  input_breadth: number | null;
  calculated_feet: number | null;
  actual_quantity_consumed: number;
  unit: string;
  line_cost_inr: number;
  item_details?: any;
}

interface Bill {
  id: string;
  bill_number: string;
  product_name: string;
  customer_name: string;
  production_cost_inr: number;
  selling_price_inr: number;
  gst_rate: number;
  gst_amount_inr: number;
  final_total_inr: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason: string | null;
  invoice_details?: any;
  decided_by_username?: string | null;
  decided_by_role?: string | null;
  decided_at: string | null;
  created_at: string;
  items?: BillItem[];
}

export function getBillFinancials(bill: Bill) {
  const finalTotal = parseFloat(bill.final_total_inr?.toString() || '0') || 0;
  const inv = bill.invoice_details || {};
  const hasInvPayment = inv.cash_amount !== undefined || inv.online_amount !== undefined || inv.total_paid !== undefined;

  const cashAmount = hasInvPayment ? (parseFloat(inv.cash_amount || '0') || 0) : 0;
  const onlineAmount = hasInvPayment ? (parseFloat(inv.online_amount || '0') || 0) : 0;
  const totalPaid = hasInvPayment
    ? (typeof inv.total_paid === 'number' ? inv.total_paid : cashAmount + onlineAmount)
    : (bill.status === 'APPROVED' ? finalTotal : 0);

  const balanceDue = hasInvPayment
    ? (typeof inv.balance_due === 'number' ? inv.balance_due : Math.max(0, finalTotal - totalPaid))
    : (bill.status === 'APPROVED' ? 0 : finalTotal);

  const isFullyPaid = balanceDue <= 0 && (totalPaid > 0 || finalTotal === 0);
  const isPartialDue = totalPaid > 0 && balanceDue > 0;
  const isUnpaidDue = totalPaid === 0 && finalTotal > 0;

  return {
    finalTotal,
    cashAmount,
    onlineAmount,
    totalPaid,
    balanceDue,
    isFullyPaid,
    isPartialDue,
    isUnpaidDue,
    hasInvPayment,
  };
}

const DEFAULT_TRANSPORT_MODES = ['Intra', 'By Road', 'Self'];

export default function WorkerPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'generate'>('dashboard');
  const [workerUsername, setWorkerUsername] = useState('Worker');
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<MaterialVariant[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Bill search and ledger filter states
  const [billSearch, setBillSearch] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [billPaymentFilter, setBillPaymentFilter] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');

  // Filtered bills
  const filteredBills = bills.filter((b) => {
    // 1. Status Filter
    if (billStatusFilter !== 'ALL' && b.status !== billStatusFilter) {
      return false;
    }

    // 2. Payment Filter
    const f = getBillFinancials(b);
    if (billPaymentFilter === 'DUE' && f.balanceDue <= 0) {
      return false;
    }
    if (billPaymentFilter === 'PAID' && f.balanceDue > 0) {
      return false;
    }

    // 3. Search Filter
    if (billSearch.trim()) {
      const q = billSearch.toLowerCase().trim();
      const numMatch = (b.bill_number || '').toLowerCase().includes(q);
      const custMatch = (b.customer_name || '').toLowerCase().includes(q);
      const prodMatch = (b.product_name || '').toLowerCase().includes(q);
      const phoneMatch = ((b.invoice_details?.party_mobile || '') as string).toLowerCase().includes(q);
      const gstinMatch = ((b.invoice_details?.party_gstin || '') as string).toLowerCase().includes(q);
      const vehicleMatch = ((b.invoice_details?.vehicle_number || '') as string).toLowerCase().includes(q);
      return numMatch || custMatch || prodMatch || phoneMatch || gstinMatch || vehicleMatch;
    }

    return true;
  });

  // Customer Statement Rollup Summary
  const customerStatementSummary = filteredBills.reduce(
    (acc, b) => {
      const f = getBillFinancials(b);
      acc.totalBilled += f.finalTotal;
      acc.totalCash += f.cashAmount;
      acc.totalOnline += f.onlineAmount;
      acc.totalPaid += f.totalPaid;
      acc.totalBalanceDue += f.balanceDue;
      acc.count += 1;
      if (f.balanceDue > 0) acc.dueCount += 1;
      return acc;
    },
    { totalBilled: 0, totalCash: 0, totalOnline: 0, totalPaid: 0, totalBalanceDue: 0, count: 0, dueCount: 0 }
  );

  // Tab content scroll ref for auto-scrolling
  const portalContentRef = useRef<HTMLDivElement>(null);

  const handleTabChange = (tab: 'dashboard' | 'generate') => {
    setActiveTab(tab);
    setTimeout(() => {
      if (portalContentRef.current) {
        portalContentRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    }
  }, []);

  const toggleTheme = (dark: boolean) => {
    setIsDarkMode(dark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark);
    }
  };


  // Form states for Bill Generation (including Vishawkarma Steel Udyog Tax Invoice fields)
  const [selectedProductId, setSelectedProductId] = useState('');
  const [showNewProductBox, setShowNewProductBox] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductFormula, setNewProductFormula] = useState<FrameFormulaType>('DOOR_2L_PLUS_B');
  const [savingNewProduct, setSavingNewProduct] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [partyGstin, setPartyGstin] = useState('');
  const [partyState, setPartyState] = useState('Haryana');
  const [partyStateCode, setPartyStateCode] = useState('06');
  const [invoiceType, setInvoiceType] = useState('Credit');
  const [transportModes, setTransportModes] = useState<string[]>(DEFAULT_TRANSPORT_MODES);
  const [transportMode, setTransportMode] = useState('Intra');
  const [showAddTransportInput, setShowAddTransportInput] = useState(false);
  const [newTransportModeInput, setNewTransportModeInput] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [placeOfSupply, setPlaceOfSupply] = useState('');
  const [narration, setNarration] = useState('');

  const [sellingPrice, setSellingPrice] = useState('');
  const [gstRate, setGstRate] = useState('0');
  const [cashAmount, setCashAmount] = useState('');
  const [onlineAmount, setOnlineAmount] = useState('');
  const [manufacturedItems, setManufacturedItems] = useState<ManufacturedItemState[]>([
    createDefaultItem('', ''),
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('ims_custom_transport_modes');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTransportModes(Array.from(new Set([...DEFAULT_TRANSPORT_MODES, ...parsed])));
          }
        }
      } catch (e) {}
    }
  }, []);

  const handleAddCustomTransport = () => {
    const trimmed = newTransportModeInput.trim();
    if (!trimmed) return;
    const updated = Array.from(new Set([...transportModes, trimmed]));
    setTransportModes(updated);
    setTransportMode(trimmed);
    setShowAddTransportInput(false);
    setNewTransportModeInput('');
    if (typeof window !== 'undefined') {
      try {
        const customOnes = updated.filter((m) => !DEFAULT_TRANSPORT_MODES.includes(m));
        localStorage.setItem('ims_custom_transport_modes', JSON.stringify(customOnes));
      } catch {}
    }
  };

  // Worker Bill Decision Gateway Modal states (Approve / reject / secret key)
  const [selectedDecisionBill, setSelectedDecisionBill] = useState<Bill | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingDecision, setProcessingDecision] = useState(false);

  const openDecisionModal = (bill: Bill) => {
    setSelectedDecisionBill(bill);
    setCommandInput('');
    setRejectionReason('');
    setShowDecisionModal(true);
  };

  const trimmedCommand = commandInput.trim();
  const normalizedCmd = trimmedCommand.toLowerCase();
  const isApproveCmd = normalizedCmd === 'approve';
  const isRejectCmd = normalizedCmd === 'reject';
  const isSecretCmd = ['rs45', 'scrap2024secret', 'secret', 'scrap'].includes(normalizedCmd);
  const isValidDecisionCmd = isApproveCmd || isRejectCmd || isSecretCmd;

  const handleExecuteDecision = async () => {
    if (!selectedDecisionBill || !isValidDecisionCmd) return;
    if (isRejectCmd && !rejectionReason.trim()) {
      alert('Please enter a rejection reason.');
      return;
    }

    setProcessingDecision(true);
    try {
      const res = await fetch('/api/admin/approve-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bill_id: selectedDecisionBill.id,
          confirmation_input: trimmedCommand,
          rejection_reason: isRejectCmd ? rejectionReason.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to process bill decision.');
        return;
      }

      if (data.approval_type === 'APPROVED_SECRET') {
        alert(
          '🔒 Secret Approval Successful!\n\n' +
          '• Consumed materials were deducted from inventory as scrap.\n' +
          '• Full order details were backed up to Google Sheets.\n' +
          '• Bill record was purged from the database.'
        );
      } else if (data.approval_type === 'REJECTED') {
        alert('Bill marked as REJECTED.');
      } else {
        alert('✓ Bill approved successfully! Material stock deducted in ERP inventory.');
      }

      setShowDecisionModal(false);
      setSelectedDecisionBill(null);
      setCommandInput('');
      setRejectionReason('');
      await Promise.all([loadCatalog(), loadBills()]);
    } catch {
      alert('Network error processing bill decision.');
    } finally {
      setProcessingDecision(false);
    }
  };

  useEffect(() => {
    checkAuth();
    loadCatalog();
    loadBills();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (data.user.role === 'ADMIN') {
        router.push('/admin');
        return;
      }
      setWorkerUsername(data.user.username);
    } catch (_) {
      router.push('/login');
    }
  };

  const loadCatalog = async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        const prods = data.products || [];
        const vars = data.variants || [];
        setProducts(prods);
        setVariants(vars);
        if (prods.length > 0 && !selectedProductId) {
          setSelectedProductId(prods[0].id);
        }
        setManufacturedItems((prev) => {
          if (prev.length === 1 && !prev[0].productId) {
            const firstP = prods[0]?.id || '';
            const firstV = vars[0]?.id || '';
            const def = getDefaultHsnAndUom(vars[0]?.category, prods[0]?.name);
            return [
              {
                ...prev[0],
                productId: firstP,
                materials: [
                  {
                    ...prev[0].materials[0],
                    materialVariantId: firstV,
                    hsnCode: def.hsn,
                    uom: def.uom,
                  },
                ],
              },
            ];
          }
          return prev;
        });
      }
    } catch (e) {
      console.error('Catalog load error:', e);
    }
  };

  const loadBills = async () => {
    try {
      const res = await fetch('/api/bills');
      if (res.ok) {
        const data = await res.json();
        const cutoff = Date.now() - 48 * 60 * 60 * 1000;
        const recentBills = (data.bills || []).filter((b: Bill) => {
          const createdTs = new Date(b.created_at).getTime();
          return isNaN(createdTs) || createdTs >= cutoff;
        });
        setBills(recentBills);
      }
    } catch (e) {
      console.error('Bills load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  // Helper to calculate dimensional or non-dimensional consumption for a single material component
  const calculateMaterialDetails = (
    mat: ItemMaterialComponent,
    parentItem: ManufacturedItemState,
    v: MaterialVariant | undefined,
    formula: FrameFormulaType
  ) => {
    if (!v) {
      return {
        feet: 0,
        autoFeet: 0,
        autoWeightKg: 0,
        finalWeightKg: 0,
        actualConsumed: 0,
        lineCost: 0,
        isDimensional: false,
      };
    }

    const isDimensional = v.category === 'COIL' || v.category === 'PIPE' || v.base_unit === 'FEET';
    const pcs = Math.max(1, parseInt(parentItem.pieceCount || '1', 10) || 1);
    const unitCost = Number(v.unit_cost_inr) || 0;

    if (isDimensional) {
      const l = mat.useItemDimensions ? (parseFloat(parentItem.inputLength) || 0) : (parseFloat(mat.customLength) || 0);
      const b = mat.useItemDimensions ? (parseFloat(parentItem.inputBreadth) || 0) : (parseFloat(mat.customBreadth) || 0);
      const autoFeet = calculateRunningFeet(formula, l, b, pcs);
      const explicitFeet = parseFloat(mat.inputLengthFeet);
      const finalFeet = !isNaN(explicitFeet) && explicitFeet > 0 ? explicitFeet : autoFeet;

      const bomGrams = Number(v.bom_weight_per_foot_grams) || (v.base_unit === 'GRAM' ? 1000 : 0);
      const autoWeightGrams = finalFeet * bomGrams;
      const autoWeightKg = autoWeightGrams / 1000.0;
      const explicitKg = parseFloat(mat.inputWeightKg);
      const finalWeightKg = !isNaN(explicitKg) && explicitKg > 0 ? explicitKg : autoWeightKg;

      let actualConsumed = 0;
      let lineCost = 0;
      if (v.base_unit === 'GRAM') {
        actualConsumed = finalWeightKg * 1000.0;
        lineCost = actualConsumed * unitCost;
      } else if (v.base_unit === 'FEET') {
        actualConsumed = finalFeet;
        lineCost = finalFeet * unitCost;
      } else {
        actualConsumed = finalWeightKg;
        lineCost = finalWeightKg * unitCost;
      }

      return {
        feet: finalFeet,
        autoFeet,
        autoWeightKg,
        finalWeightKg,
        actualConsumed,
        lineCost,
        isDimensional: true,
      };
    } else {
      const qty = parseFloat(mat.quantityConsumed) || parseFloat(mat.inputWeightKg) || 0;
      const finalWeightKg = v.base_unit === 'KG' ? qty : 0;
      const actualConsumed = qty;
      const lineCost = qty * unitCost;

      return {
        feet: 0,
        autoFeet: 0,
        autoWeightKg: 0,
        finalWeightKg,
        actualConsumed,
        lineCost,
        isDimensional: false,
      };
    }
  };

  // Item & Material Handlers
  const addManufacturedItem = () => {
    const firstP = products[0]?.id || '';
    const firstV = variants[0]?.id || '';
    const def = getDefaultHsnAndUom(variants[0]?.category, products[0]?.name);
    setManufacturedItems((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(2, 9),
        productId: firstP,
        pieceCount: '1',
        inputLength: '7',
        inputBreadth: '3',
        itemPrice: '',
        materials: [
          {
            id: Math.random().toString(36).substring(2, 9),
            materialVariantId: firstV,
            useItemDimensions: true,
            customLength: '7',
            customBreadth: '3',
            inputLengthFeet: '',
            inputWeightKg: '',
            quantityConsumed: '',
            rate: '',
            itemPrice: '',
            hsnCode: def.hsn,
            uom: def.uom,
          },
        ],
      },
    ]);
  };

  const removeManufacturedItem = (itemIdx: number) => {
    if (manufacturedItems.length <= 1) return;
    setManufacturedItems((prev) => prev.filter((_, i) => i !== itemIdx));
  };

  const updateManufacturedItem = (
    itemIdx: number,
    field: keyof Omit<ManufacturedItemState, 'id' | 'materials'>,
    value: string
  ) => {
    setManufacturedItems((prev) => {
      const next = [...prev];
      next[itemIdx] = { ...next[itemIdx], [field]: value };
      if (field === 'productId' && value === 'OTHER') {
        setShowNewProductBox(true);
      }
      return next;
    });
  };

  const addMaterialToItem = (itemIdx: number) => {
    const item = manufacturedItems[itemIdx];
    const firstV = variants[0]?.id || '';
    const prod = products.find((p) => p.id === item?.productId);
    const def = getDefaultHsnAndUom(variants[0]?.category, prod?.name);

    setManufacturedItems((prev) => {
      const next = [...prev];
      const curItem = { ...next[itemIdx] };
      curItem.materials = [
        ...curItem.materials,
        {
          id: Math.random().toString(36).substring(2, 9),
          materialVariantId: firstV,
          useItemDimensions: true,
          customLength: curItem.inputLength || '7',
          customBreadth: curItem.inputBreadth || '3',
          inputLengthFeet: '',
          inputWeightKg: '',
          quantityConsumed: '',
          rate: '',
          itemPrice: '',
          hsnCode: def.hsn,
          uom: def.uom,
        },
      ];
      next[itemIdx] = curItem;
      return next;
    });
  };

  const removeMaterialFromItem = (itemIdx: number, matIdx: number) => {
    setManufacturedItems((prev) => {
      const next = [...prev];
      const curItem = { ...next[itemIdx] };
      if (curItem.materials.length <= 1) return prev;
      curItem.materials = curItem.materials.filter((_, m) => m !== matIdx);
      next[itemIdx] = curItem;
      return next;
    });
  };

  const updateItemMaterial = (
    itemIdx: number,
    matIdx: number,
    field: keyof Omit<ItemMaterialComponent, 'id'>,
    value: any
  ) => {
    setManufacturedItems((prev) => {
      const next = [...prev];
      const curItem = { ...next[itemIdx] };
      const mats = [...curItem.materials];
      mats[matIdx] = { ...mats[matIdx], [field]: value };

      if (field === 'materialVariantId') {
        const chosenV = variants.find((v) => v.id === value);
        const prod = products.find((p) => p.id === curItem.productId);
        if (chosenV) {
          const def = getDefaultHsnAndUom(chosenV.category, prod?.name || chosenV.name);
          mats[matIdx].hsnCode = def.hsn;
          mats[matIdx].uom = def.uom;
        }
      }

      if (field === 'rate') {
        const rateNum = parseFloat(value);
        const mat = mats[matIdx];
        const v = variants.find((variant) => variant.id === mat.materialVariantId);
        const prod = products.find((p) => p.id === curItem.productId);
        const formula: FrameFormulaType = prod ? prod.frame_formula_type : 'DOOR_2L_PLUS_B';
        const calc = calculateMaterialDetails(mat, curItem, v, formula);
        const pcs = Math.max(1, parseInt(curItem.pieceCount || '1', 10) || 1);
        const billQty = mat.uom.toUpperCase() === 'RMT' || mat.uom.toUpperCase() === 'FT'
          ? calc.feet
          : mat.uom.toLowerCase() === 'kg'
          ? calc.finalWeightKg
          : parseFloat(mat.quantityConsumed) || pcs;

        if (!isNaN(rateNum) && rateNum > 0 && billQty > 0) {
          mats[matIdx].itemPrice = (rateNum * billQty).toFixed(2);
        }
      }

      curItem.materials = mats;
      next[itemIdx] = curItem;
      return next;
    });
  };

  const handleAddNewProduct = async () => {
    if (!newProductName.trim()) {
      setFormError('Please enter a name for the new product');
      return;
    }
    setSavingNewProduct(true);
    setFormError('');
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProductName.trim(),
          frame_formula_type: newProductFormula,
        }),
      });
      const data = await res.json();
      if (res.ok && data.product) {
        const updatedProducts = [...products.filter((p) => p.id !== data.product.id), data.product];
        setProducts(updatedProducts);
        setSelectedProductId(data.product.id);
        setManufacturedItems((prev) =>
          prev.map((it) => (it.productId === 'OTHER' ? { ...it, productId: data.product.id } : it))
        );
        setShowNewProductBox(false);
        setNewProductName('');
      } else {
        setFormError(data.error || 'Failed to add product');
      }
    } catch {
      setFormError('Network error while adding product');
    } finally {
      setSavingNewProduct(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const formulaType: FrameFormulaType =
    selectedProductId === 'OTHER'
      ? newProductFormula
      : selectedProduct
      ? selectedProduct.frame_formula_type
      : 'DOOR_2L_PLUS_B';

  // Live Calculations for Preview (supports per-item & per-material quantities & prices)
  let totalMetalWeightKg = 0;
  let totalRunningFeet = 0;
  let estimatedProductionCost = 0;
  let combinedItemsPrice = 0;

  manufacturedItems.forEach((item) => {
    const itemPriceVal = parseFloat(item.itemPrice);
    if (!isNaN(itemPriceVal) && itemPriceVal > 0) {
      combinedItemsPrice += itemPriceVal;
    }

    const lineProd = products.find((p) => p.id === item.productId);
    const lineFormula: FrameFormulaType = lineProd ? lineProd.frame_formula_type : formulaType;

    item.materials.forEach((mat) => {
      const matPriceVal = parseFloat(mat.itemPrice);
      if (!isNaN(matPriceVal) && matPriceVal > 0 && (!itemPriceVal || itemPriceVal <= 0)) {
        combinedItemsPrice += matPriceVal;
      }

      const v = variants.find((itemV) => itemV.id === mat.materialVariantId);
      if (!v) return;

      const calc = calculateMaterialDetails(mat, item, v, lineFormula);
      totalRunningFeet += calc.feet;
      totalMetalWeightKg += calc.finalWeightKg;
      estimatedProductionCost += calc.lineCost;
    });
  });

  const effectiveBaseAmount =
    combinedItemsPrice > 0 ? combinedItemsPrice : parseFloat(sellingPrice) || 0;

  const numericGstRate = !isNaN(parseFloat(gstRate)) ? parseFloat(gstRate) : 0;
  const { gstAmountInr, finalTotalInr } = calculateGst(
    effectiveBaseAmount,
    numericGstRate
  );

  const cashVal = parseFloat(cashAmount) || 0;
  const onlineVal = parseFloat(onlineAmount) || 0;
  const totalPaid = cashVal + onlineVal;
  const balanceDue = Math.max(0, finalTotalInr - totalPaid);
  const changeReturn = totalPaid > finalTotalInr ? totalPaid - finalTotalInr : 0;

  const handlePreviewDraftInvoice = () => {
    const draftItems: any[] = [];

    manufacturedItems.forEach((item) => {
      const lineProd = products.find((p) => p.id === item.productId);
      const lineFormula: FrameFormulaType = lineProd ? lineProd.frame_formula_type : 'DOOR_2L_PLUS_B';
      const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
      const itemPriceVal = parseFloat(item.itemPrice) || 0;

      item.materials.forEach((mat, mIdx) => {
        const v = variants.find((variant) => variant.id === mat.materialVariantId);
        const calc = calculateMaterialDetails(mat, item, v, lineFormula);
        const billQty = mat.uom.toUpperCase() === 'RMT' || mat.uom.toUpperCase() === 'FT'
          ? calc.feet
          : mat.uom.toLowerCase() === 'kg'
          ? calc.finalWeightKg
          : parseFloat(mat.quantityConsumed) || pcs;

        const matPriceVal = parseFloat(mat.itemPrice) || 0;
        const lineAmt = matPriceVal > 0 
          ? matPriceVal 
          : (mIdx === 0 && itemPriceVal > 0 ? itemPriceVal : 0);

        draftItems.push({
          material_name: v?.name || 'ITEM',
          category: v?.category || 'COIL',
          calculated_feet: calc.feet,
          actual_quantity_consumed: calc.actualConsumed,
          unit: v?.base_unit || 'KG',
          item_details: {
            item_detail: lineProd && item.productId !== 'DIRECT' 
              ? `${lineProd.name} (${v?.name || ''})` 
              : v?.name || 'ITEM',
            hsn_code: mat.hsnCode || '7308',
            billing_qty: billQty || 1,
            uom: mat.uom || 'RMT',
            rate: parseFloat(mat.rate) || (billQty > 0 ? lineAmt / billQty : lineAmt),
            gst_percent: numericGstRate,
            gst_amount: lineAmt * (numericGstRate / 100.0),
            taxable_amount: lineAmt,
          },
        });
      });
    });

    const draftBill = {
      bill_number: 'DRAFT-PREVIEW',
      customer_name: customerName.trim() || 'Party Name',
      selling_price_inr: effectiveBaseAmount,
      gst_rate: numericGstRate,
      gst_amount_inr: gstAmountInr,
      final_total_inr: finalTotalInr,
      created_at: new Date().toISOString(),
      invoice_details: {
        invoice_type: invoiceType,
        party_name: customerName.trim() || 'Party Name',
        party_address: partyAddress.trim() || '-',
        party_gstin: partyGstin.trim() || '-',
        party_state: partyState,
        party_state_code: partyStateCode,
        transport_mode: transportMode,
        vehicle_number: vehicleNumber.trim() || '-',
        place_of_supply: placeOfSupply.trim() || partyAddress.trim() || partyState,
        narration: narration.trim(),
        cash_amount: cashVal,
        online_amount: onlineVal,
        total_paid: totalPaid,
        balance_due: balanceDue,
      },
      items: draftItems,
    };
    openAndPrintTaxInvoice(draftBill, 'Draft Preview');
  };

  const handleSubmitBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customerName.trim()) {
      setFormError('Customer name is required');
      return;
    }
    if (effectiveBaseAmount <= 0) {
      setFormError('Please enter item prices or a base selling price');
      return;
    }

    for (let i = 0; i < manufacturedItems.length; i++) {
      const it = manufacturedItems[i];
      for (let j = 0; j < it.materials.length; j++) {
        if (!it.materials[j].materialVariantId) {
          setFormError(`Please select a material for Item #${i + 1}, Material #${j + 1}`);
          return;
        }
      }
    }

    const firstValidProd = manufacturedItems.find(
      (it) => it.productId && it.productId !== 'DIRECT' && it.productId !== 'OTHER'
    );
    const resolvedPrimaryProductId = firstValidProd?.productId || products[0]?.id;

    setSubmitting(true);
    try {
      const flatItems: any[] = [];

      manufacturedItems.forEach((item) => {
        const lineProd = products.find((p) => p.id === item.productId);
        const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
        const itemPriceVal = parseFloat(item.itemPrice) || 0;

        item.materials.forEach((mat, mIdx) => {
          const v = variants.find((variant) => variant.id === mat.materialVariantId);
          const isDim = v?.category === 'COIL' || v?.category === 'PIPE' || v?.base_unit === 'FEET';
          const l = mat.useItemDimensions ? (parseFloat(item.inputLength) || undefined) : (parseFloat(mat.customLength) || undefined);
          const b = mat.useItemDimensions ? (parseFloat(item.inputBreadth) || undefined) : (parseFloat(mat.customBreadth) || undefined);
          const matPriceVal = parseFloat(mat.itemPrice);
          const linePrice = !isNaN(matPriceVal) && matPriceVal > 0 
            ? matPriceVal 
            : (mIdx === 0 && itemPriceVal > 0 ? itemPriceVal : undefined);

          flatItems.push({
            product_id:
              item.productId && item.productId !== 'DIRECT' && item.productId !== 'OTHER'
                ? item.productId
                : resolvedPrimaryProductId,
            material_variant_id: mat.materialVariantId,
            item_detail:
              lineProd && item.productId !== 'DIRECT'
                ? `${lineProd.name} (${v?.name || ''})`
                : v?.name || 'STEEL ITEM',
            hsn_code: mat.hsnCode || '7308',
            uom: mat.uom || (isDim ? 'RMT' : v?.base_unit === 'GRAM' ? 'kg' : v?.base_unit || 'PCS'),
            rate: mat.rate ? parseFloat(mat.rate) : undefined,
            piece_count: pcs,
            input_length: l,
            input_breadth: b,
            input_weight_kg: mat.inputWeightKg ? parseFloat(mat.inputWeightKg) : undefined,
            quantity_consumed: mat.quantityConsumed ? parseFloat(mat.quantityConsumed) : undefined,
            item_price_inr: linePrice,
            gst_percent: numericGstRate,
          });
        });
      });

      const payload = {
        product_id: resolvedPrimaryProductId,
        custom_product_name: newProductName.trim() || undefined,
        custom_formula_type: newProductFormula || undefined,
        customer_name: customerName.trim(),
        selling_price_inr: effectiveBaseAmount,
        gst_rate: numericGstRate,
        invoice_details: {
          invoice_type: invoiceType,
          party_name: customerName.trim(),
          party_address: partyAddress.trim(),
          party_gstin: partyGstin.trim(),
          party_state: partyState,
          party_state_code: partyStateCode,
          transport_mode: transportMode,
          vehicle_number: vehicleNumber.trim(),
          place_of_supply: placeOfSupply.trim() || partyAddress.trim() || partyState,
          narration: narration.trim(),
          cash_amount: cashVal,
          online_amount: onlineVal,
          total_paid: totalPaid,
          balance_due: balanceDue,
        },
        items: flatItems,
      };

      const res = await fetch('/api/bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to submit bill');
        return;
      }

      setCustomerName('');
      setPartyAddress('');
      setPartyGstin('');
      setVehicleNumber('');
      setPlaceOfSupply('');
      setNarration('');
      setSellingPrice('');
      setCashAmount('');
      setOnlineAmount('');
      setNewProductName('');
      setShowNewProductBox(false);
      setManufacturedItems([createDefaultItem(products[0]?.id || '', variants[0]?.id || '')]);
      await Promise.all([loadCatalog(), loadBills()]);
      handleTabChange('dashboard');
    } catch (err: any) {
      setFormError(err.message || 'Network error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  // Advance to next text box when Enter is pressed (and previous on Shift+Enter)
  const handleFormKeyDownAdvance = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter') return;

    const target = e.target as HTMLElement;
    // Don't intercept Enter on textareas or buttons
    if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') {
      return;
    }

    // Don't intercept if user is typing inside SearchableSelect search box or custom transport input
    if (target.closest('[data-searchable-select-input]') || target.closest('[data-custom-transport-input]')) {
      return;
    }

    e.preventDefault();

    const form = e.currentTarget;
    const focusableSelectors = [
      'input:not([type="hidden"]):not([disabled]):not([readonly])',
      'select:not([disabled])',
      'button[data-searchable-select-trigger="true"]:not([disabled])',
      'button[type="submit"]:not([disabled])',
    ].join(', ');

    const elements = Array.from(form.querySelectorAll<HTMLElement>(focusableSelectors)).filter((el) => {
      return el.offsetParent !== null && !el.closest('[data-ignore-advance]');
    });

    const currentIndex = elements.indexOf(target);
    if (currentIndex !== -1) {
      if (e.shiftKey) {
        const prev = elements[currentIndex - 1];
        if (prev) {
          prev.focus();
          try {
            if (prev instanceof HTMLInputElement && ['text', 'search', 'tel', 'url'].includes(prev.type)) {
              prev.select();
            }
          } catch {}
        }
      } else {
        const next = elements[currentIndex + 1];
        if (next) {
          next.focus();
          try {
            if (next instanceof HTMLInputElement && ['text', 'search', 'tel', 'url'].includes(next.type)) {
              next.select();
            }
          } catch {}
        }
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3" />
            PENDING APPROVAL
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle className="w-3 h-3" />
            APPROVED
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
            <XCircle className="w-3 h-3" />
            REJECTED
          </span>
        );
      default:
        return null;
    }
  };


  const pendingCount = bills.filter((b) => b.status === 'PENDING').length;
  const approvedRecentCount = bills.filter((b) => b.status === 'APPROVED').length;
  const rejectedRecentCount = bills.filter((b) => b.status === 'REJECTED').length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row pb-24 lg:pb-6">
      {/* Left Sidebar — Figma PNG 5 Soft Pastel Sky-Blue Navigation */}
      <aside className="hidden lg:flex w-[248px] shrink-0 self-stretch min-h-[calc(100vh-1.5rem)] rounded-[24px] bg-[#D6E8F8] dark:bg-[#111C33] m-3 mr-0 select-none">
        <div className="sticky top-3 flex flex-col justify-between p-5 h-[calc(100vh-1.5rem)] w-full">
          <div>
            <div className="flex items-center gap-3 px-2 pt-1 pb-7">
              <ImsCubeLogo className="w-8 h-9 shrink-0" />
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white block leading-none">
                  Inventory
                </span>
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 block mt-0.5">
                  Worker Portal
                </span>
              </div>
            </div>

            <nav className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-15rem)] scrollbar-none">
              <button
                type="button"
                onClick={() => handleTabChange('dashboard')}
                className={`w-full relative flex items-center justify-between px-3.5 py-3 rounded-xl text-sm transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'dashboard' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <span className="flex items-center gap-3">
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] rounded-full font-bold ${
                    activeTab === 'dashboard'
                      ? 'bg-[#006EC4] text-white'
                      : 'bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {bills.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('generate')}
                className={`w-full relative flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm transition-all ${
                  activeTab === 'generate'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'generate' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <Plus className="w-4 h-4 shrink-0" />
                <span>Create Bill</span>
              </button>
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#BFD8EE] dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out ({workerUsername})</span>
            </button>

            <div className="bg-[#C5DEF3] dark:bg-slate-800 p-1 rounded-xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => toggleTheme(false)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${
                !isDarkMode ? 'bg-[#006EC4] text-white shadow-sm' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => toggleTheme(true)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${
                isDarkMode ? 'bg-[#006EC4] text-white shadow-sm' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
        </div>
      </aside>


      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#F8FAFC]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 px-3.5 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden shrink-0">
                <ImsCubeLogo className="w-7 h-8" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate flex items-center gap-1.5">
                  <span>Hello {workerUsername}</span>
                  <span role="img" aria-label="wave">👋</span>
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  Worker Production Portal • Operator: <span className="text-[#006EC4] dark:text-sky-400 font-mono font-medium">{workerUsername}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Create Bill button for Mobile */}
              <button
                type="button"
                onClick={() => handleTabChange('generate')}
                className={`lg:hidden px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95 ${
                  activeTab === 'generate'
                    ? 'bg-[#005A9E] text-white ring-2 ring-[#006EC4]/50'
                    : 'bg-[#006EC4] hover:bg-[#005A9E] text-white'
                }`}
                title="Create Bill"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden xs:inline sm:inline">Create Bill</span>
                <span className="xs:hidden sm:hidden">Bill</span>
              </button>

              <button
                type="button"
                onClick={() => toggleTheme(!isDarkMode)}
                className="lg:hidden p-2 rounded-xl bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                title="Toggle Theme"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="hidden sm:flex items-center gap-2.5 bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 shadow-sm">
                <div className="w-8 h-8 rounded-lg bg-[#D6E8F8] dark:bg-sky-900/60 text-[#006EC4] dark:text-sky-300 font-bold text-xs flex items-center justify-center uppercase">
                  {workerUsername.slice(0, 2)}
                </div>
                <div className="text-left pr-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{workerUsername}</div>
                  <div className="text-[10px] text-slate-400 leading-tight">Production Operator</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="lg:hidden p-2 text-slate-500 hover:text-red-500 bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-800 rounded-xl transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 sm:pb-8 flex-1">
          {activeTab === 'dashboard' && (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:p-5 shadow-ims-card flex flex-col items-center text-center">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF4E5] dark:bg-amber-950/70 text-amber-500 flex items-center justify-center mb-2">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{pendingCount}</p>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">Pending (In queue)</span>
                </div>

                <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:p-5 shadow-ims-card flex flex-col items-center text-center">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E6F9F0] dark:bg-emerald-950/70 text-emerald-500 flex items-center justify-center mb-2">
                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{approvedRecentCount}</p>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">Approved (48h)</span>
                </div>

                <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:p-5 shadow-ims-card flex flex-col items-center text-center">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-50 dark:bg-red-950/70 text-red-500 flex items-center justify-center mb-2">
                    <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{rejectedRecentCount}</p>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">Rejected (48h)</span>
                </div>
              </div>

              {/* Tab Content Destination Anchor */}
              <div ref={portalContentRef} className="scroll-mt-24 sm:scroll-mt-20" />

            {/* Bills List & Customer AR Statement */}
            <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-ims-card overflow-hidden space-y-4 p-4 sm:p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#006EC4]" />
                    Submitted Bill History &amp; Customer Ledger
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Orders from the last 48 hours. Search customer to inspect payment breakdowns &amp; balance statements.
                  </p>
                </div>
                <button
                  onClick={() => handleTabChange('generate')}
                  className="w-full sm:w-auto justify-center px-4 py-2 bg-[#006EC4] hover:bg-[#005A9E] text-white text-xs font-medium rounded-[10px] flex items-center gap-1.5 shadow-sm transition shrink-0"
                >
                  <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span>Generate Bill</span>
                </button>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    placeholder="Search client, bill#, phone..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-[#006EC4] transition shadow-xs"
                  />
                  {billSearch && (
                    <button
                      type="button"
                      onClick={() => setBillSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs p-1"
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Status Filter Pills */}
                <div className="inline-flex items-center gap-1 bg-[#F4F6F9] dark:bg-slate-900 p-1 rounded-[10px] border border-slate-200/80 dark:border-slate-800 text-xs shrink-0 self-start sm:self-auto">
                  <button
                    onClick={() => setBillStatusFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billStatusFilter === 'ALL'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    All Status
                  </button>
                  <button
                    onClick={() => setBillStatusFilter('PENDING')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billStatusFilter === 'PENDING'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Pending
                  </button>
                  <button
                    onClick={() => setBillStatusFilter('APPROVED')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billStatusFilter === 'APPROVED'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Approved
                  </button>
                </div>

                {/* Payment Filter Pills */}
                <div className="inline-flex items-center gap-1 bg-[#F4F6F9] dark:bg-slate-900 p-1 rounded-[10px] border border-slate-200/80 dark:border-slate-800 text-xs shrink-0 self-start sm:self-auto">
                  <button
                    onClick={() => setBillPaymentFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billPaymentFilter === 'ALL'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    All Pay
                  </button>
                  <button
                    onClick={() => setBillPaymentFilter('DUE')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billPaymentFilter === 'DUE'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-amber-600 dark:text-amber-400 hover:text-amber-700'
                    }`}
                  >
                    Due Only
                  </button>
                  <button
                    onClick={() => setBillPaymentFilter('PAID')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billPaymentFilter === 'PAID'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-700'
                    }`}
                  >
                    Fully Paid
                  </button>
                </div>
              </div>

              {/* Customer Statement Rollup Card (Automatically displays when searching customer) */}
              {billSearch.trim().length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#EEF5FC]/70 dark:bg-sky-950/30 border border-[#006EC4]/30 space-y-3 shadow-xs animate-in fade-in duration-150">
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-[#006EC4]/20">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#006EC4] animate-pulse"></span>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Customer Ledger Statement: &ldquo;{billSearch.trim()}&rdquo;
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-900 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/30 font-mono">
                        {customerStatementSummary.count} Bills Found
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBillSearch('')}
                      className="text-xs font-semibold text-[#006EC4] dark:text-sky-300 hover:underline flex items-center gap-1"
                    >
                      <span>✕ Clear Search</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 uppercase text-[10px] font-sans block">Total Billed</span>
                      <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white block mt-0.5">
                        ₹{customerStatementSummary.totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-slate-400 font-sans block mt-0.5">
                        Across {customerStatementSummary.count} bill(s)
                      </span>
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-emerald-600 dark:text-emerald-400 uppercase text-[10px] font-sans block font-semibold">
                        Cash Received
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                        ₹{customerStatementSummary.totalCash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-slate-400 font-sans block mt-0.5">In cash register</span>
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-sky-600 dark:text-sky-400 uppercase text-[10px] font-sans block font-semibold">
                        Online / UPI Received
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-sky-600 dark:text-sky-400 block mt-0.5">
                        ₹{customerStatementSummary.totalOnline.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-slate-400 font-sans block mt-0.5">Bank / UPI Transfer</span>
                    </div>

                    <div className={`p-3 rounded-xl border ${
                      customerStatementSummary.totalBalanceDue > 0
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                    }`}>
                      <span className={`uppercase text-[10px] font-sans block font-bold ${
                        customerStatementSummary.totalBalanceDue > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {customerStatementSummary.totalBalanceDue > 0 ? 'Total Outstanding Due' : 'Account Balance'}
                      </span>
                      <span className={`text-base sm:text-lg font-extrabold block mt-0.5 ${
                        customerStatementSummary.totalBalanceDue > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'
                      }`}>
                        ₹{customerStatementSummary.totalBalanceDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className={`text-[10px] font-sans block mt-0.5 font-semibold ${
                        customerStatementSummary.totalBalanceDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {customerStatementSummary.totalBalanceDue > 0
                          ? `⚠️ Due across ${customerStatementSummary.dueCount} bill(s)`
                          : '✓ All bills cleared & fully paid'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="py-12 text-center text-slate-400 text-sm">Loading orders...</div>
              ) : filteredBills.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] flex items-center justify-center mx-auto mb-3">
                    <FileText className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Nothing found.</p>
                  <p className="text-xs text-slate-400 mt-1">
                    No bills match your current customer search or payment filters.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBills.map((bill) => {
                    const f = getBillFinancials(bill);

                    return (
                      <div key={bill.id} className="p-4 sm:p-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-start justify-between flex-wrap gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#006EC4] dark:text-sky-400">#{bill.bill_number}</span>
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#EEF5FC] dark:bg-sky-950/50 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25 font-medium">
                                {bill.product_name}
                              </span>
                              {getStatusBadge(bill.status)}
                              {bill.status === 'APPROVED' && bill.decided_by_username && (
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono">
                                  Approved by @{bill.decided_by_username}
                                </span>
                              )}
                              {bill.status === 'REJECTED' && bill.decided_by_username && (
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-mono">
                                  Rejected by @{bill.decided_by_username}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">Customer: <b className="text-slate-900 dark:text-white">{bill.customer_name}</b></p>
                            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                              Submitted: {new Date(bill.created_at).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>

                          <div className="text-right flex flex-col items-end gap-2">
                            <div>
                              <p className="text-base font-bold text-slate-900 dark:text-white font-mono">
                                ₹{f.finalTotal.toFixed(2)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Base: ₹{parseFloat(bill.selling_price_inr.toString()).toFixed(2)} + GST ({bill.gst_rate}%): ₹{parseFloat(bill.gst_amount_inr.toString()).toFixed(2)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {bill.status === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() => openDecisionModal(bill)}
                                  className="px-3.5 py-1.5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  Review &amp; Approve
                                </button>
                              )}
                              {bill.status === 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => openAndPrintTaxInvoice(bill, 'Original Copy')}
                                  className="px-3.5 py-1.5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  Tax Invoice
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Financial Split: Cash, Online & Balance Due */}
                        <div className="mt-3 grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 text-xs font-mono">
                          <div>
                            <span className="text-slate-400 text-[10px] font-sans uppercase block">Total Bill</span>
                            <span className="font-bold text-slate-900 dark:text-white block mt-0.5">
                              ₹{f.finalTotal.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-sans uppercase block font-semibold">
                              Received
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                              ₹{f.totalPaid.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-sans block">
                              Cash: ₹{f.cashAmount.toFixed(0)} | UPI: ₹{f.onlineAmount.toFixed(0)}
                            </span>
                          </div>
                          <div>
                            <span className={`text-[10px] font-sans uppercase block font-bold ${
                              f.balanceDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                            }`}>
                              Balance Due
                            </span>
                            <span className={`font-bold block mt-0.5 ${
                              f.balanceDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                            }`}>
                              ₹{f.balanceDue.toFixed(2)}
                            </span>
                            <span className={`text-[9px] font-bold block uppercase ${
                              f.balanceDue > 0 ? 'text-amber-600' : 'text-emerald-600'
                            }`}>
                              {f.balanceDue > 0 ? 'Pending Due' : 'Cleared ✓'}
                            </span>
                          </div>
                        </div>

                        {bill.status === 'REJECTED' && bill.rejection_reason && (
                          <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Rejection Reason:</span> {bill.rejection_reason}
                              <span className="block text-[10px] text-red-500/80 mt-0.5">This rejected bill will automatically clear in 24 hours.</span>
                            </div>
                          </div>
                        )}

                        {bill.items && bill.items.length > 0 && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap gap-2 text-xs font-mono">
                            {bill.items.map((it, idx) => (
                              <span key={idx} className="px-3 py-1 bg-[#EEF5FC] dark:bg-sky-950/40 rounded-full border border-[#006EC4]/30 text-slate-700 dark:text-slate-200">
                                {it.material_name}:{' '}
                                {it.input_length && it.input_breadth
                                  ? `${it.input_length}x${it.input_breadth}ft (${it.calculated_feet}ft)`
                                  : ''}{' '}
                                <b className="text-[#006EC4] dark:text-sky-400">
                                  {it.unit === 'GRAM' ? `${(parseFloat(it.actual_quantity_consumed.toString()) / 1000.0).toFixed(2)} kg` : `${it.actual_quantity_consumed} ${it.unit}`}
                                </b>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}


        {/* ===================================================================
            TAB 2: GENERATE PRODUCTION BILL
            =================================================================== */}
        {activeTab === 'generate' && (
          <form onSubmit={handleSubmitBill} onKeyDown={handleFormKeyDownAdvance} className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-ims-card">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#006EC4]" />
                    New Manufacturing Production Order
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Dimensional input ($L \times B$) automatically calculates running feet and metal weight.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTabChange('dashboard')}
                    className="text-xs px-3.5 py-1.5 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium transition"
                  >
                    ← Back to Dashboard
                  </button>
                </div>
              </div>

              {formError && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/50 rounded-xl text-xs text-red-600 dark:text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Step 1: Party Details & Transport Details */}
              <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#006EC4] dark:text-sky-400">
                    1. Party Details &amp; Transport Info (Tax Invoice Header)
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">Vishawkarma Steel Udyog Format</span>
                </div>


                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Party / Customer Name <span className="text-red-500">*</span></label>
                    <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Dashmesh Door Store" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#006EC4]" required />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Party Address (City / Pin / Ph.)</label>
                    <input type="text" value={partyAddress} onChange={(e) => setPartyAddress(e.target.value)} placeholder="e.g. Shop No 01, Raisinghnagar Road, Sri Vijay Nagar (335704)" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#006EC4]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Party GSTIN / UIN</label>
                    <input type="text" value={partyGstin} onChange={(e) => setPartyGstin(e.target.value.toUpperCase())} placeholder="e.g. 08AAUFD0041L1Z9" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Party State &amp; Code</label>
                    <select
                      value={`${partyState}|${partyStateCode}`}
                      onChange={(e) => {
                        const [st, code] = e.target.value.split('|');
                        setPartyState(st);
                        setPartyStateCode(code);
                      }}
                      className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={`${st.name}|${st.code}`}>
                          {st.name} (StateCode: {st.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Transport &amp; Bill Type</label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddTransportInput(!showAddTransportInput);
                          setNewTransportModeInput('');
                        }}
                        className={`text-[10px] font-semibold hover:underline ${
                          showAddTransportInput
                            ? 'text-rose-500 hover:text-rose-600'
                            : 'text-[#006EC4] dark:text-sky-400'
                        }`}
                      >
                        {showAddTransportInput ? '✕ Cancel' : '+ Add Mode'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {showAddTransportInput ? (
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            autoFocus
                            data-custom-transport-input="true"
                            value={newTransportModeInput}
                            onChange={(e) => setNewTransportModeInput(e.target.value)}
                            placeholder="Type & press Enter..."
                            className="w-full pl-2.5 pr-7 py-2.5 bg-white dark:bg-slate-900 border-2 border-[#006EC4] rounded-[10px] text-slate-900 dark:text-slate-100 text-xs focus:outline-none shadow-xs font-medium"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                                handleAddCustomTransport();
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowAddTransportInput(false);
                                setNewTransportModeInput('');
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddTransportInput(false);
                              setNewTransportModeInput('');
                            }}
                            className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs p-0.5"
                            title="Cancel (Esc)"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <select
                          value={transportMode}
                          onChange={(e) => {
                            if (e.target.value === '__ADD_NEW__') {
                              setShowAddTransportInput(true);
                              setNewTransportModeInput('');
                            } else {
                              setTransportMode(e.target.value);
                            }
                          }}
                          className="w-full px-2 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs"
                        >
                          {transportModes.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                          <option value="__ADD_NEW__">+ Other / Add New...</option>
                        </select>
                      )}

                      <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value)} className="w-full px-2 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs">
                        <option value="Credit">Credit</option>
                        <option value="Cash">Cash</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Vehicle Number</label>
                    <input type="text" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="e.g. HR57B4842" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Place of Supply</label>
                    <input type="text" value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)} placeholder="e.g. Sri Vijay Nagar (Rj)" className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Narration / Remarks (Optional)</label>
                    <input type="text" value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Optional invoice narration..." className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs" />
                  </div>
                </div>
              </div>


              {showNewProductBox && (
                <div className="mb-5 p-4 rounded-2xl bg-[#EEF5FC] dark:bg-sky-950/30 border border-[#006EC4]/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#006EC4] dark:text-sky-300 uppercase tracking-wider">
                      Add New Product to Catalog
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNewProductBox(false)}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      ✕ Close
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">New Product / Item Name <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={newProductName}
                        onChange={(e) => setNewProductName(e.target.value)}
                        placeholder="Enter any product or item name (e.g. Copper Door, Paint, Grill, Lock, etc.)"
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#006EC4]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingNewProduct}
                      onClick={handleAddNewProduct}
                      className="sm:w-auto py-2.5 px-5 bg-[#006EC4] hover:bg-[#005A9E] disabled:opacity-50 text-white text-xs font-medium rounded-[10px] transition shadow-sm flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {savingNewProduct ? 'Saving...' : 'Save & Select Product'}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Manufactured Items & Component Materials Used (Multi-Material BOM) */}
              <div className="space-y-4 mb-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#006EC4]" />
                      2. Items Built, Dimensions &amp; Materials Used (BOM)
                    </label>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Each item built (e.g. Door, Window) can use multiple materials (Coil, Pipe, Hinges, Paint) with automated quantity &amp; weight calculation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addManufacturedItem}
                    className="w-full sm:w-auto justify-center text-xs px-3.5 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium flex items-center gap-1.5 transition shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Item Built</span>
                  </button>
                </div>

                {manufacturedItems.map((item, itemIdx) => {
                  const lineProd = products.find((p) => p.id === item.productId);
                  const isDirectItem = item.productId === 'DIRECT';
                  const formula: FrameFormulaType = lineProd ? lineProd.frame_formula_type : formulaType;
                  const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
                  const itemLength = parseFloat(item.inputLength) || 0;
                  const itemBreadth = parseFloat(item.inputBreadth) || 0;
                  const itemPerimeterFeet = calculateRunningFeet(formula, itemLength, itemBreadth, 1);

                  // Calculate item-level aggregates
                  let itemTotalMetalKg = 0;
                  let itemEstCost = 0;
                  item.materials.forEach((mat) => {
                    const v = variants.find((variant) => variant.id === mat.materialVariantId);
                    const calc = calculateMaterialDetails(mat, item, v, formula);
                    itemTotalMetalKg += calc.finalWeightKg;
                    itemEstCost += calc.lineCost;
                  });

                  return (
                    <div
                      key={item.id}
                      className="p-4 sm:p-5 bg-[#F8FAFC] dark:bg-slate-900/70 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm"
                    >
                      {/* Item Header */}
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#006EC4] dark:text-sky-400 font-mono">
                            Item #{itemIdx + 1} — {lineProd ? lineProd.name : isDirectItem ? 'Direct Item' : 'Manufactured Product'}
                          </span>
                          {!isDirectItem && itemPerimeterFeet > 0 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 font-mono">
                              Perimeter: {itemPerimeterFeet.toFixed(2)} ft / unit
                            </span>
                          )}
                        </div>
                        {manufacturedItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeManufacturedItem(itemIdx)}
                            className="text-slate-500 hover:text-red-600 text-xs flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
                            title="Remove Entire Item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Item</span>
                          </button>
                        )}
                      </div>

                      {/* Parent Item Built Configuration */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <div className="sm:col-span-5 lg:col-span-6">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Item Built / Product <span className="text-red-500">*</span>
                          </label>
                          <SearchableSelect
                            value={item.productId}
                            onChange={(val) => updateManufacturedItem(itemIdx, 'productId', val)}
                            options={[
                              ...products.map((p) => ({
                                value: p.id,
                                label: p.name,
                              })),
                              {
                                value: 'DIRECT',
                                label: 'Direct Item (Hardware / Paint / Other)',
                              },
                              {
                                value: 'OTHER',
                                label: 'Other / Add New Product...',
                              },
                            ]}
                            placeholder="Select product..."
                            searchPlaceholder="Type to search product..."
                          />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Units / Pcs Built
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={item.pieceCount}
                            onChange={(e) => updateManufacturedItem(itemIdx, 'pieceCount', e.target.value)}
                            placeholder="1"
                            className="w-full px-3 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                          />
                        </div>

                        {!isDirectItem ? (
                          <div className="sm:col-span-3 lg:col-span-2">
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              Dimensions (L × B ft)
                            </label>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="number"
                                step="0.01"
                                value={item.inputLength}
                                onChange={(e) => updateManufacturedItem(itemIdx, 'inputLength', e.target.value)}
                                placeholder="L (ft)"
                                className="w-full px-2.5 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                title="Length in feet"
                              />
                              <input
                                type="number"
                                step="0.01"
                                value={item.inputBreadth}
                                onChange={(e) => updateManufacturedItem(itemIdx, 'inputBreadth', e.target.value)}
                                placeholder="B (ft)"
                                className="w-full px-2.5 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                title="Breadth in feet"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="sm:col-span-3 lg:col-span-2 flex items-center text-xs text-slate-400 pt-5">
                            Direct material consumption
                          </div>
                        )}

                        <div className="sm:col-span-2 lg:col-span-2">
                          <label className="block text-xs font-semibold text-[#006EC4] dark:text-sky-400 mb-1">
                            Item Selling Price (₹)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={item.itemPrice}
                            onChange={(e) => updateManufacturedItem(itemIdx, 'itemPrice', e.target.value)}
                            placeholder="e.g. 4500"
                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#006EC4] rounded-lg text-[#006EC4] dark:text-sky-300 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-[#006EC4]"
                            title="Finished item price"
                          />
                        </div>
                      </div>

                      {/* Component Materials Used (BOM Breakdown) */}
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                            <span>Materials &amp; Hardware Used for this {lineProd?.name || 'Item'}:</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-100 dark:bg-sky-950 text-[#006EC4] dark:text-sky-300">
                              {item.materials.length} Material{item.materials.length > 1 ? 's' : ''} Attached
                            </span>
                          </span>
                        </div>

                        {item.materials.map((mat, matIdx) => {
                          const chosenV = variants.find((v) => v.id === mat.materialVariantId);
                          const calc = calculateMaterialDetails(mat, item, chosenV, formula);
                          const isDim = calc.isDimensional;

                          return (
                            <div
                              key={mat.id}
                              className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
                                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 font-mono">
                                  Material #{matIdx + 1}: {chosenV ? chosenV.name : 'Choose Component'}
                                </span>
                                {item.materials.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeMaterialFromItem(itemIdx, matIdx)}
                                    className="text-slate-400 hover:text-red-500 text-xs p-1 rounded transition"
                                    title="Remove this material"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                                    Raw Material / Component <span className="text-red-500">*</span>
                                  </label>
                                  <SearchableSelect
                                    value={mat.materialVariantId}
                                    onChange={(val) => updateItemMaterial(itemIdx, matIdx, 'materialVariantId', val)}
                                    options={variants.map((v) => {
                                      const stockStr = v.base_unit === 'GRAM'
                                        ? `${(v.current_stock / 1000).toFixed(1)} kg`
                                        : `${v.current_stock} ${v.base_unit}`;
                                      return {
                                        value: v.id,
                                        label: v.name,
                                        badge: v.category,
                                        sublabel: `Stock: ${stockStr}`,
                                        category: v.category,
                                      };
                                    })}
                                    placeholder="Select material..."
                                    searchPlaceholder="Search material by name or category..."
                                  />
                                </div>

                                {isDim ? (
                                  <>
                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 font-mono">
                                        Length Used (ft) {calc.autoFeet > 0 ? `(Auto: ${calc.autoFeet.toFixed(2)})` : ''}
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={mat.inputLengthFeet}
                                        onChange={(e) => updateItemMaterial(itemIdx, matIdx, 'inputLengthFeet', e.target.value)}
                                        placeholder={calc.autoFeet > 0 ? `${calc.autoFeet.toFixed(2)} ft (auto)` : 'Length in ft'}
                                        className="w-full px-2.5 py-2 bg-[#EEF5FC]/70 dark:bg-slate-900 border border-[#006EC4]/40 rounded-lg text-[#006EC4] dark:text-sky-300 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-[#006EC4]"
                                        title="Length used in feet (write manually or leave blank for auto)"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 font-mono">
                                        Weight (kg) {calc.autoWeightKg > 0 ? `(Auto: ${calc.autoWeightKg.toFixed(2)})` : ''}
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={mat.inputWeightKg}
                                        onChange={(e) => updateItemMaterial(itemIdx, matIdx, 'inputWeightKg', e.target.value)}
                                        placeholder={calc.autoWeightKg > 0 ? `${calc.autoWeightKg.toFixed(2)} kg (auto)` : 'Weight in kg'}
                                        className="w-full px-2.5 py-2 bg-[#FFF4E5]/60 dark:bg-slate-900 border border-amber-400/50 rounded-lg text-amber-700 dark:text-amber-300 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-amber-500"
                                        title="Scale weight in kg (write manually or leave blank for auto)"
                                      />
                                    </div>
                                  </>
                                ) : chosenV ? (
                                  <>
                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 font-mono truncate">
                                        Quantity / Weight ({chosenV.base_unit})
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={mat.quantityConsumed}
                                        onChange={(e) => updateItemMaterial(itemIdx, matIdx, 'quantityConsumed', e.target.value)}
                                        placeholder={chosenV.base_unit === 'PIECE' ? 'e.g. 3' : chosenV.base_unit === 'LITRE' ? 'e.g. 0.5' : 'e.g. 5'}
                                        className="w-full px-2.5 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                        required
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 truncate">
                                        HSN &amp; UOM
                                      </label>
                                      <div className="grid grid-cols-2 gap-1">
                                        <input
                                          type="text"
                                          value={mat.hsnCode}
                                          onChange={(e) => updateItemMaterial(itemIdx, matIdx, 'hsnCode', e.target.value)}
                                          placeholder="7308"
                                          className="w-full px-2 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                        />
                                        <select
                                          value={mat.uom}
                                          onChange={(e) => updateItemMaterial(itemIdx, matIdx, 'uom', e.target.value)}
                                          className="w-full px-1.5 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                        >
                                          <option value="PCS">PCS</option>
                                          <option value="LTR">LTR</option>
                                          <option value="kg">kg</option>
                                          <option value="RMT">RMT</option>
                                        </select>
                                      </div>
                                    </div>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}

                        {/* Button to add another material to this item */}
                        <button
                          type="button"
                          onClick={() => addMaterialToItem(itemIdx)}
                          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#006EC4]/40 hover:border-[#006EC4] bg-[#EEF5FC]/60 hover:bg-[#EEF5FC] dark:bg-sky-950/20 dark:hover:bg-sky-950/40 text-[#006EC4] dark:text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Another Material to this {lineProd?.name || 'Item'} (e.g. Pipe, Hinges, Paint)</span>
                        </button>

                        {/* Item mini-summary footer */}
                        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          <span>Item Metal Weight: <strong className="text-amber-600 dark:text-amber-400">{itemTotalMetalKg.toFixed(2)} kg</strong></span>
                          <span>Est. BOM Cost: <strong className="text-slate-700 dark:text-slate-300">₹{itemEstCost.toFixed(2)}</strong></span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Step 3: Commercials, Optional GST (0% Default) & Combined Total Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    4. Combined Items Price / Base (₹)
                  </label>
                  {combinedItemsPrice > 0 ? (
                    <div className="w-full px-3.5 py-2.5 bg-[#EEF5FC] dark:bg-sky-950/50 border border-[#006EC4]/30 rounded-[10px] text-[#006EC4] dark:text-sky-300 text-sm font-mono font-bold flex items-center justify-between">
                      <span>₹{combinedItemsPrice.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-normal">Auto-summed from {manufacturedItems.length} item(s)</span>
                    </div>
                  ) : (
                    <input
                      type="number"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      placeholder="Enter item prices above or total here"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-[#006EC4] font-mono"
                      required={combinedItemsPrice <= 0}
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    5. GST (Optional — 0% Default)
                  </label>
                  <select
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-[#006EC4] font-mono"
                  >
                    <option value="0">0% (No GST — Default)</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% (Standard GST)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#006EC4] dark:text-sky-400 mb-1.5">
                    6. Final Combined Total (₹)
                  </label>
                  <div className="w-full px-3.5 py-2.5 bg-[#E6F9F0] dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 rounded-[10px] text-emerald-700 dark:text-emerald-300 text-sm font-mono font-bold flex items-center justify-between">
                    <span>₹{finalTotalInr.toFixed(2)}</span>
                    <span className="text-[10px] text-slate-500 font-normal">Incl. ₹{gstAmountInr.toFixed(2)} GST</span>
                  </div>
                </div>
              </div>

              {/* Payment Mode Collection Breakdown (Cash, Online, Balance Due) */}
              <div className="mt-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3.5 shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2.5">
                  <Calculator className="w-4 h-4 text-[#006EC4]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Payment Collection &amp; Settlement (Cash / Online / Due)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                      Cash Collected (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={cashAmount}
                      onChange={(e) => setCashAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 bg-[#F8FAFC] dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 rounded-[10px] text-emerald-800 dark:text-emerald-300 font-mono text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
                      Online / UPI Collected (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={onlineAmount}
                      onChange={(e) => setOnlineAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 bg-[#F8FAFC] dark:bg-slate-950 border border-sky-300 dark:border-sky-700 rounded-[10px] text-[#006EC4] dark:text-sky-300 font-mono text-xs font-bold focus:outline-none focus:ring-1 focus:ring-[#006EC4]"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Total Collected Amount
                    </span>
                    <div className="px-3 py-2.5 bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[10px] font-mono text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between">
                      <span>₹{totalPaid.toFixed(2)}</span>
                      <span className="text-[10px] font-normal text-slate-400">
                        {totalPaid >= finalTotalInr ? 'Paid in full' : 'Partial'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {totalPaid > finalTotalInr ? 'Change Return (₹)' : 'Remaining / Balance Due (₹)'}
                    </span>
                    <div className={`px-3 py-2.5 rounded-[10px] border font-mono text-xs font-bold flex items-center justify-between ${
                      totalPaid > finalTotalInr
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 text-blue-700 dark:text-blue-300'
                        : balanceDue > 0
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    }`}>
                      <span>
                        ₹{totalPaid > finalTotalInr ? changeReturn.toFixed(2) : balanceDue.toFixed(2)}
                      </span>
                      <span className="text-[10px] font-bold uppercase">
                        {totalPaid > finalTotalInr ? 'Return Change' : balanceDue > 0 ? 'Due / Credit' : 'Zero Balance'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>


              {/* Step 4: Summary Card */}
              <div className="mt-5 p-4 bg-[#EEF5FC] dark:bg-slate-900 rounded-2xl border border-[#006EC4]/25 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                <div>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Auto Length Used:</p>
                  <p className="text-sm sm:text-base font-bold text-[#006EC4] dark:text-sky-300">{totalRunningFeet.toFixed(2)} ft</p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Total Metal Weight:</p>
                  <p className="text-sm sm:text-base font-bold text-amber-600 dark:text-amber-300">{totalMetalWeightKg.toFixed(2)} kg</p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">GST Amount ({gstRate}%):</p>
                  <p className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200">₹{gstAmountInr.toFixed(2)}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Final Total Amount:</p>
                  <p className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">₹{finalTotalInr.toFixed(2)}</p>
                </div>
              </div>

              {/* Submit & Preview Buttons */}
              <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => handleTabChange('dashboard')}
                  className="w-full sm:w-auto px-5 py-3 min-h-[46px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-[10px] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePreviewDraftInvoice}
                  className="w-full sm:flex-1 py-3 min-h-[46px] bg-[#EEF5FC] dark:bg-slate-900 hover:bg-[#D6E8F8] border border-[#006EC4]/30 text-[#006EC4] dark:text-sky-300 text-sm font-semibold rounded-[10px] transition-colors flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Preview Draft Tax Invoice
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:flex-1 py-3 min-h-[46px] bg-[#006EC4] hover:bg-[#005A9E] disabled:opacity-50 text-white text-sm font-semibold rounded-[10px] transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  {submitting ? 'Generating Bill...' : 'Generate Bill'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        )}
      </main>


      {/* WORKER BILL DECISION GATEWAY MODAL */}
      {showDecisionModal && selectedDecisionBill && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/30 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#152036] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-7 shadow-ims-modal space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#006EC4]" />
                  Bill Decision Gateway — #{selectedDecisionBill.bill_number}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Review production consumption and specify routing command.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDecisionModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Product</span>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedDecisionBill.product_name}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Customer</span>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedDecisionBill.customer_name}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Worker</span>
                <p className="font-semibold text-[#006EC4] dark:text-sky-400 font-mono">@{workerUsername}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Final Bill Total</span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                  ₹{parseFloat(selectedDecisionBill.final_total_inr?.toString() || '0').toFixed(2)}
                </p>
              </div>
            </div>

            {selectedDecisionBill.invoice_details && (selectedDecisionBill.invoice_details.cash_amount !== undefined || selectedDecisionBill.invoice_details.online_amount !== undefined) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#EEF5FC]/60 dark:bg-slate-950 p-3.5 rounded-2xl border border-[#006EC4]/25 text-xs font-mono">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Cash Collected</span>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{parseFloat(selectedDecisionBill.invoice_details.cash_amount || '0').toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Online / UPI</span>
                  <p className="font-bold text-sky-600 dark:text-sky-400">
                    ₹{parseFloat(selectedDecisionBill.invoice_details.online_amount || '0').toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Total Paid</span>
                  <p className="font-bold text-slate-900 dark:text-white">
                    ₹{parseFloat(selectedDecisionBill.invoice_details.total_paid || '0').toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Balance Due</span>
                  <p className={`font-bold ${parseFloat(selectedDecisionBill.invoice_details.balance_due || '0') > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {parseFloat(selectedDecisionBill.invoice_details.balance_due || '0') > 0 ? `₹${parseFloat(selectedDecisionBill.invoice_details.balance_due).toFixed(2)}` : 'Fully Paid ✓'}
                  </p>
                </div>
              </div>
            )}

            {selectedDecisionBill.items && selectedDecisionBill.items.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Materials to Consume</span>
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F4F6F9] dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-[10px] uppercase border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2">Material</th>
                        <th className="px-3 py-2">Dimensions</th>
                        <th className="px-3 py-2 text-right">Feet</th>
                        <th className="px-3 py-2 text-right">Quantity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono text-[11px]">
                      {selectedDecisionBill.items.map((item, idx) => (
                        <tr key={item.id || `dec-item-${idx}`}>
                          <td className="px-3 py-2 font-sans font-medium text-slate-800 dark:text-slate-200">{item.material_name}</td>
                          <td className="px-3 py-2 text-slate-500">
                            {item.input_length && item.input_breadth ? `${item.input_length}' × ${item.input_breadth}'` : 'Direct'}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-300">{item.calculated_feet ? `${item.calculated_feet} ft` : '-'}</td>
                          <td className="px-3 py-2 text-right font-bold text-[#006EC4] dark:text-sky-400">
                            {item.unit === 'GRAM'
                              ? `${(parseFloat(item.actual_quantity_consumed.toString()) / 1000).toFixed(2)} kg`
                              : `${item.actual_quantity_consumed} ${item.unit}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirmation Action <span className="text-slate-400 font-normal">(Type &quot;Approve&quot;, &quot;reject&quot;, or Secret Key)</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder="Type Approve, reject, or Secret Key (e.g. rs45)"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono placeholder-slate-400 focus:outline-none focus:border-[#006EC4]"
                />
              </div>

                {isApproveCmd && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-semibold">Bill Approval (@{workerUsername}):</strong>
                      Consumes material stock from ERP inventory ledger and marks bill as Approved by @{workerUsername}.
                    </div>
                  </div>
                )}

                {isSecretCmd && (
                  <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-700 dark:text-purple-300 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-purple-600 dark:text-purple-400" />
                    <div>
                      <strong className="block font-semibold">🔒 Secret Authorization Key Recognized ({trimmedCommand}):</strong>
                      Processes this order in stealth mode. Materials will be deducted from ERP stock as production scrap, order details will be backed up to Google Sheets, and the bill record will be purged from the database.
                    </div>
                  </div>
                )}

                {isRejectCmd && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Reason for Rejection <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Incorrect dimensions, revised pricing needed"
                      className="w-full bg-white dark:bg-slate-950 border border-red-300 dark:border-rose-500/50 rounded-[10px] px-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-red-500"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-slate-400 mr-1">Quick Fill Mode:</span>
                <button
                  type="button"
                  onClick={() => setCommandInput('Approve')}
                  className="px-3.5 py-1 rounded-full bg-[#EEF5FC] hover:bg-[#D6E8F8] text-[#006EC4] border border-[#006EC4]/40 text-xs font-medium transition"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setCommandInput('reject')}
                  className="px-3.5 py-1 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium transition"
                >
                  Reject Bill
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowDecisionModal(false)}
                  disabled={processingDecision}
                  className="px-5 py-2.5 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDecision}
                  disabled={!isValidDecisionCmd || processingDecision || (isRejectCmd && !rejectionReason.trim())}
                  className={`px-6 py-2.5 rounded-[10px] font-medium text-xs transition shadow-sm flex items-center gap-1.5 ${
                    !isValidDecisionCmd
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      : isRejectCmd
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : isSecretCmd
                      ? 'bg-purple-600 hover:bg-purple-700 text-white'
                      : 'bg-[#006EC4] hover:bg-[#005A9E] text-white'
                  }`}
                >
                  {processingDecision
                    ? 'Processing...'
                    : isRejectCmd
                    ? 'Confirm Rejection'
                    : isSecretCmd
                    ? 'Confirm Secret Approval'
                    : 'Confirm Approval'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111C33]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-safe">
          <div className="grid grid-cols-2 gap-2 p-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleTabChange('dashboard')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'dashboard'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-[#EEF5FC] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>48h History ({bills.length})</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('generate')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'generate'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-[#EEF5FC] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Create Bill</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

