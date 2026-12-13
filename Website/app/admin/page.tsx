'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  LogOut,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Box,
  AlertTriangle,
  FileText,
  DollarSign,
  Search,
  Filter,
  Layers,
  ShieldCheck,
  RefreshCw,
  Eye,
  Info,
  Calendar,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  AlertOctagon,
  Percent,
  Printer,
  Sun,
  Moon,
  LayoutGrid,
  Calculator,
  Trash2,
  ChevronRight,
  AlertCircle,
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


interface User {
  id: string;
  username: string;
  role: 'ADMIN' | 'WORKER';
}

interface AdminStats {
  total_inventory_valuation: number;
  total_investment_inr?: number;
  total_metal_kg: number;
  low_stock_count: number;
  official_sales_inr: number;
  official_gst_inr: number;
  official_total_revenue_inr: number;
  official_production_cost_inr: number;
  approved_bills_count: number;
  scrap_sale_revenue_inr: number;
  today_purchases_inr: number;
  today_receipts_count: number;
  pending_count: number;
  rejected_count: number;
}

interface InventoryItem {
  id: string;
  material_variant_id?: string;
  material_name: string;
  category: 'COIL' | 'PIPE' | 'HINGES' | 'PAINT' | 'OTHER';
  base_unit: string;
  display_unit?: string;
  total_stock_display?: number;
  used_stock_display?: number;
  normal_used_stock_display?: number;
  secret_used_stock_display?: number;
  remaining_stock_display?: number;
  current_stock_display?: number;
  allocated_stock_display?: number;
  available_stock_display?: number;
  properties: any;
  bom_weight_per_foot_grams: number;
  unit_cost_inr: number;
  current_stock: number;
  stock_valuation_inr: number;
  total_investment_inr?: number;
  is_active: boolean;
}

interface WorkerAccount {
  id: string;
  username: string;
  role: 'WORKER';
  is_active: boolean;
  created_at: string;
  bills_count: number;
}

interface LedgerEntry {
  id: string;
  material_name: string;
  category: string;
  base_unit: string;
  transaction_type: string;
  quantity_delta: number;
  unit_cost_inr: number;
  supplier_name: string | null;
  invoice_no: string | null;
  notes: string | null;
  created_by_username: string | null;
  created_at: string;
}

interface BillItem {
  id: string;
  material_name: string;
  category: string;
  base_unit: string;
  input_length: number | null;
  input_breadth: number | null;
  calculated_feet: number | null;
  actual_quantity_consumed: number;
  unit: string;
  line_cost_inr: number;
}

interface Bill {
  id: string;
  bill_number: string;
  product_name: string;
  frame_formula_type: string;
  worker_username: string;
  customer_name: string;
  production_cost_inr: number;
  selling_price_inr: number;
  gst_rate: number;
  gst_amount_inr: number;
  final_total_inr: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason: string | null;
  decided_by_username: string | null;
  decided_at: string | null;
  created_at: string;
  invoice_details?: any;
  items?: BillItem[];
}

interface ScrapSaleRecord {
  id: string;
  material_variant_id?: string;
  item_name: string;
  category?: string;
  quantity_kg: number;
  quantity_display?: number;
  unit?: string;
  total_amount: number;
  status?: 'UNSOLD' | 'SOLD';
  notes: string | null;
  created_at: string;
  created_by: string;
}

interface ScrapMaterialSummary {
  material_variant_id: string;
  material_name: string;
  category: string;
  unit: string;
  total_scrap_generated: number;
  unsold_scrap: number;
  sold_scrap: number;
  sold_revenue_inr: number;
}

interface ProductMaster {
  id: string;
  name: string;
  frame_formula_type: string;
  description: string | null;
  is_active: boolean;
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

const createDefaultMaterialAdmin = (variantId: string = '', cat?: string, prodName?: string): ItemMaterialComponent => {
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

const createDefaultItemAdmin = (prodId: string = '', variantId: string = '', cat?: string, prodName?: string): ManufacturedItemState => {
  return {
    id: Math.random().toString(36).substring(2, 9),
    productId: prodId,
    pieceCount: '1',
    inputLength: '7',
    inputBreadth: '3',
    itemPrice: '',
    materials: [createDefaultMaterialAdmin(variantId, cat, prodName)],
  };
};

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

export default function AdminPortalPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'queue' | 'inventory' | 'history' | 'scrap' | 'workers' | 'masters' | 'generate'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Tab content scroll ref to smoothly auto-scroll below common cards
  const tabContentRef = useRef<HTMLDivElement>(null);

  const handleTabChange = (tab: 'dashboard' | 'queue' | 'inventory' | 'history' | 'scrap' | 'workers' | 'masters' | 'generate') => {
    setActiveTab(tab);
    setTimeout(() => {
      if (tabContentRef.current) {
        tabContentRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  // Form states for Bill Generation in Admin Portal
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
    createDefaultItemAdmin('', ''),
  ]);
  const [submittingAdminBill, setSubmittingAdminBill] = useState(false);
  const [adminBillFormError, setAdminBillFormError] = useState('');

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
      } catch (e) {
        // ignore
      }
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


  // Stats & Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [ledgerHistory, setLedgerHistory] = useState<LedgerEntry[]>([]);
  const [pendingBills, setPendingBills] = useState<Bill[]>([]);
  const [allBills, setAllBills] = useState<Bill[]>([]);
  const [unsoldScrap, setUnsoldScrap] = useState<ScrapSaleRecord[]>([]);
  const [scrapSales, setScrapSales] = useState<ScrapSaleRecord[]>([]);
  const [scrapSummary, setScrapSummary] = useState<ScrapMaterialSummary[]>([]);
  const [scrapTotals, setScrapTotals] = useState<{ total_unsold_qty: number; total_sold_qty: number; total_sold_revenue_inr: number }>({
    total_unsold_qty: 0,
    total_sold_qty: 0,
    total_sold_revenue_inr: 0,
  });
  const [products, setProducts] = useState<ProductMaster[]>([]);
  const [workers, setWorkers] = useState<WorkerAccount[]>([]);

  // Worker Management states
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerPassword, setNewWorkerPassword] = useState('');
  const [creatingWorker, setCreatingWorker] = useState(false);
  const [workerActionLoading, setWorkerActionLoading] = useState<string | null>(null);

  // Product Master states
  const [newMasterProductName, setNewMasterProductName] = useState('');
  const [newMasterFormula, setNewMasterFormula] = useState('DOOR_2L_PLUS_B');
  const [creatingMasterProduct, setCreatingMasterProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [bomEdits, setBomEdits] = useState<Record<string, string>>({});
  const [savingBomId, setSavingBomId] = useState<string | null>(null);

  // Search & Filter
  const [billSearch, setBillSearch] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState<'ALL' | 'APPROVED' | 'REJECTED'>('ALL');
  const [billPaymentFilter, setBillPaymentFilter] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');
  const [inventorySearch, setInventorySearch] = useState('');

  // Modals
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingDecision, setProcessingDecision] = useState(false);

  const [showInspectModal, setShowInspectModal] = useState(false);
  const [inspectBill, setInspectBill] = useState<Bill | null>(null);

  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [stockUseNewProduct, setStockUseNewProduct] = useState(false);
  const [stockProductName, setStockProductName] = useState('');
  const [stockCategory, setStockCategory] = useState('COIL');
  const [stockMeasurementUnit, setStockMeasurementUnit] = useState('kg');
  const [stockVariantId, setStockVariantId] = useState('');
  const [stockPurchasedQty, setStockPurchasedQty] = useState('');
  const [stockTotalInvestment, setStockTotalInvestment] = useState('');
  const [stockScrapSplitGrams, setStockScrapSplitGrams] = useState('');
  const [stockUnitCost, setStockUnitCost] = useState('');
  const [stockSupplier, setStockSupplier] = useState('');
  const [stockInvoice, setStockInvoice] = useState('');
  const [stockNotes, setStockNotes] = useState('');
  const [savingStock, setSavingStock] = useState(false);

  const [showScrapSaleModal, setShowScrapSaleModal] = useState(false);
  const [scrapSaleEntryId, setScrapSaleEntryId] = useState<string>('');
  const [scrapSaleVariantId, setScrapSaleVariantId] = useState('');
  const [scrapSaleItemLabel, setScrapSaleItemLabel] = useState('');
  const [scrapSaleUnit, setScrapSaleUnit] = useState('KG');
  const [scrapSaleMaxQty, setScrapSaleMaxQty] = useState<number>(0);
  const [scrapSaleQtyKg, setScrapSaleQtyKg] = useState('');
  const [scrapSaleAmountInr, setScrapSaleAmountInr] = useState('');
  const [scrapSaleNotes, setScrapSaleNotes] = useState('');
  const [savingScrapSale, setSavingScrapSale] = useState(false);
  const [deletingVariantId, setDeletingVariantId] = useState<string | null>(null);

  // Helper to calculate dimensional or non-dimensional consumption for a single material component (Admin)
  const calculateMaterialDetailsAdmin = (
    mat: ItemMaterialComponent,
    parentItem: ManufacturedItemState,
    v: InventoryItem | undefined,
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

  // Item & Material Handlers (Admin)
  const addManufacturedItemAdmin = () => {
    const firstP = products[0]?.id || '';
    const firstV = inventory[0]?.id || '';
    const def = getDefaultHsnAndUom(inventory[0]?.category, products[0]?.name);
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

  const removeManufacturedItemAdmin = (itemIdx: number) => {
    if (manufacturedItems.length <= 1) return;
    setManufacturedItems((prev) => prev.filter((_, i) => i !== itemIdx));
  };

  const updateManufacturedItemAdmin = (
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

  const addMaterialToItemAdmin = (itemIdx: number) => {
    const item = manufacturedItems[itemIdx];
    const firstV = inventory[0]?.id || '';
    const prod = products.find((p) => p.id === item?.productId);
    const def = getDefaultHsnAndUom(inventory[0]?.category, prod?.name);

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

  const removeMaterialFromItemAdmin = (itemIdx: number, matIdx: number) => {
    setManufacturedItems((prev) => {
      const next = [...prev];
      const curItem = { ...next[itemIdx] };
      if (curItem.materials.length <= 1) return prev;
      curItem.materials = curItem.materials.filter((_, m) => m !== matIdx);
      next[itemIdx] = curItem;
      return next;
    });
  };

  const updateItemMaterialAdmin = (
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
        const chosenV = inventory.find((v) => v.id === value);
        const prod = products.find((p) => p.id === curItem.productId);
        if (chosenV) {
          const def = getDefaultHsnAndUom(chosenV.category, prod?.name || chosenV.material_name);
          mats[matIdx].hsnCode = def.hsn;
          mats[matIdx].uom = def.uom;
        }
      }

      if (field === 'rate') {
        const rateNum = parseFloat(value);
        const mat = mats[matIdx];
        const v = inventory.find((variant) => variant.id === mat.materialVariantId);
        const prod = products.find((p) => p.id === curItem.productId);
        const formula: FrameFormulaType = (prod ? prod.frame_formula_type : 'DOOR_2L_PLUS_B') as FrameFormulaType;
        const calc = calculateMaterialDetailsAdmin(mat, curItem, v, formula);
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

  const handleAddNewProductAdmin = async () => {
    if (!newProductName.trim()) {
      setAdminBillFormError('Please enter a name for the new product');
      return;
    }
    setSavingNewProduct(true);
    setAdminBillFormError('');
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
        setAdminBillFormError(data.error || 'Failed to add product');
      }
    } catch {
      setAdminBillFormError('Network error while adding product');
    } finally {
      setSavingNewProduct(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const formulaType: FrameFormulaType =
    selectedProductId === 'OTHER'
      ? newProductFormula
      : selectedProduct
      ? (selectedProduct.frame_formula_type as FrameFormulaType)
      : 'DOOR_2L_PLUS_B';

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
    const lineFormula: FrameFormulaType = (lineProd ? lineProd.frame_formula_type : formulaType) as FrameFormulaType;

    item.materials.forEach((mat) => {
      const matPriceVal = parseFloat(mat.itemPrice);
      if (!isNaN(matPriceVal) && matPriceVal > 0 && (!itemPriceVal || itemPriceVal <= 0)) {
        combinedItemsPrice += matPriceVal;
      }

      const v = inventory.find((itemV) => itemV.id === mat.materialVariantId);
      if (!v) return;

      const calc = calculateMaterialDetailsAdmin(mat, item, v, lineFormula);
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

  const handlePreviewDraftInvoiceAdmin = () => {
    const draftItems: any[] = [];

    manufacturedItems.forEach((item) => {
      const lineProd = products.find((p) => p.id === item.productId);
      const lineFormula: FrameFormulaType = (lineProd ? lineProd.frame_formula_type : 'DOOR_2L_PLUS_B') as FrameFormulaType;
      const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
      const itemPriceVal = parseFloat(item.itemPrice) || 0;

      item.materials.forEach((mat, mIdx) => {
        const v = inventory.find((variant) => variant.id === mat.materialVariantId);
        const calc = calculateMaterialDetailsAdmin(mat, item, v, lineFormula);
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
          material_name: v?.material_name || 'ITEM',
          category: v?.category || 'COIL',
          calculated_feet: calc.feet,
          actual_quantity_consumed: calc.actualConsumed,
          unit: v?.base_unit || 'KG',
          item_details: {
            item_detail: lineProd && item.productId !== 'DIRECT' 
              ? `${lineProd.name} (${v?.material_name || ''})` 
              : v?.material_name || 'ITEM',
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

  const handleSubmitAdminBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminBillFormError('');

    if (!customerName.trim()) {
      setAdminBillFormError('Customer name is required');
      return;
    }

    if (effectiveBaseAmount <= 0) {
      setAdminBillFormError('Please enter item prices or a base selling price');
      return;
    }

    for (let i = 0; i < manufacturedItems.length; i++) {
      const it = manufacturedItems[i];
      for (let j = 0; j < it.materials.length; j++) {
        if (!it.materials[j].materialVariantId) {
          setAdminBillFormError(`Please select a material for Item #${i + 1}, Material #${j + 1}`);
          return;
        }
      }
    }

    const firstValidProd = manufacturedItems.find(
      (it) => it.productId && it.productId !== 'DIRECT' && it.productId !== 'OTHER'
    );
    const resolvedPrimaryProductId = firstValidProd?.productId || products[0]?.id;

    setSubmittingAdminBill(true);
    try {
      const flatItems: any[] = [];

      manufacturedItems.forEach((item) => {
        const lineProd = products.find((p) => p.id === item.productId);
        const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
        const itemPriceVal = parseFloat(item.itemPrice) || 0;

        item.materials.forEach((mat, mIdx) => {
          const v = inventory.find((variant) => variant.id === mat.materialVariantId);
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
                ? `${lineProd.name} (${v?.material_name || ''})`
                : v?.material_name || 'STEEL ITEM',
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
        setAdminBillFormError(data.error || 'Failed to submit bill');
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
      setManufacturedItems([createDefaultItemAdmin(products[0]?.id || '', inventory[0]?.id || '')]);
      await loadAllData();
      handleTabChange('queue');
    } catch (err: any) {
      setAdminBillFormError(err.message || 'Network error occurred');
    } finally {
      setSubmittingAdminBill(false);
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

  useEffect(() => {
    checkAuth();
    loadAllData();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (!response.ok) {
        router.push('/login');
        return;
      }
      const data = await response.json();
      if (!data.user || data.user.role?.toUpperCase() !== 'ADMIN') {
        router.push('/portal');
        return;
      }
      setCurrentUser(data.user);
    } catch {
      router.push('/login');
    }
  };

  const loadAllData = async () => {
    setRefreshing(true);
    try {
      const [statsRes, invRes, ledgerRes, pendingRes, allRes, scrapRes, prodRes, workersRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/inventory'),
        fetch('/api/inventory?history=true'),
        fetch('/api/bills?filter=pending'),
        fetch('/api/bills'),
        fetch('/api/admin/scrap-sale'),
        fetch('/api/products'),
        fetch('/api/admin/workers'),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats || statsData);
      }

      if (invRes.ok) {
        const invData = await invRes.json();
        setInventory(invData.items || []);
        if (invData.items?.length > 0 && !stockVariantId) {
          const initialId = invData.items[0].id || invData.items[0].material_variant_id;
          setStockVariantId(initialId);
          setScrapSaleVariantId(initialId);
        }
      }

      if (ledgerRes.ok) {
        const ledgerData = await ledgerRes.json();
        setLedgerHistory(ledgerData.ledger || []);
      }

      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingBills(pendingData.bills || []);
      }

      if (allRes.ok) {
        const allData = await allRes.json();
        setAllBills(allData.bills || []);
      }

      if (scrapRes.ok) {
        const scrapData = await scrapRes.json();
        setUnsoldScrap(scrapData.unsold_scrap || []);
        setScrapSales(scrapData.sales || []);
        setScrapSummary(scrapData.summary || []);
        if (scrapData.totals) {
          setScrapTotals(scrapData.totals);
        }
      }

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        const prods = prodData.products || [];
        setProducts(prods);
        setManufacturedItems((prev) => {
          if (prev.length === 1 && !prev[0].productId && prods.length > 0) {
            return [
              {
                ...prev[0],
                productId: prods[0].id,
              },
            ];
          }
          return prev;
        });
      }

      if (workersRes.ok) {
        const workersData = await workersRes.json();
        setWorkers(workersData.workers || []);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
    }
  };

  // ==========================================================================
  // BILL REVIEW ROUTER
  // ==========================================================================
  const openDecisionModal = (bill: Bill) => {
    setSelectedBill(bill);
    setCommandInput('');
    setRejectionReason('');
    setShowApprovalModal(true);
  };

  const normalizedCommand = commandInput.trim().toLowerCase();
  const isApprove = normalizedCommand === 'approve';
  const isReject = normalizedCommand === 'reject';
  const isSecret = ['rs45', 'scrap2024secret', 'secret', 'scrap'].includes(normalizedCommand);
  const isValidCommand = isApprove || isSecret || isReject;

  const handleExecuteDecision = async () => {
    if (!selectedBill || !isValidCommand) return;
    if (isReject && !rejectionReason.trim()) {
      alert('A rejection reason is required to reject this bill.');
      return;
    }

    setProcessingDecision(true);
    try {
      const response = await fetch('/api/admin/approve-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bill_id: selectedBill.id,
          confirmation_input: commandInput.trim(),
          rejection_reason: rejectionReason.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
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
          alert('✓ Bill processed. Production stock updated in ERP inventory.');
        }
        setShowApprovalModal(false);
        setSelectedBill(null);
        setCommandInput('');
        setRejectionReason('');
        loadAllData();
      } else {
        alert(data.error || 'Decision processing failed');
      }
    } catch (err: any) {
      alert('Network error while processing decision');
    } finally {
      setProcessingDecision(false);
    }
  };

  // ==========================================================================
  // INVENTORY & TOTAL INVESTMENT SINGLE-ENTRY ADDITION
  // ==========================================================================
  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenName = stockUseNewProduct ? stockProductName.trim() : '';
    if ((!stockUseNewProduct && !stockVariantId) || (stockUseNewProduct && !chosenName) || !stockPurchasedQty) {
      alert('Please provide Product Name, Measurement Unit, Quantity, and Total Investment.');
      return;
    }

    setSavingStock(true);
    try {
      const response = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_variant_id: stockUseNewProduct ? undefined : stockVariantId,
          product_name: stockUseNewProduct ? chosenName : undefined,
          category: stockCategory,
          measurement_unit: stockMeasurementUnit,
          quantity: parseFloat(stockPurchasedQty),
          purchased_quantity: parseFloat(stockPurchasedQty),
          total_investment: stockTotalInvestment !== '' ? parseFloat(stockTotalInvestment) : undefined,
          defective_scrap_grams: parseFloat(stockScrapSplitGrams || '0'),
          unit_cost_inr: parseFloat(stockUnitCost || '0'),
          supplier_name: stockSupplier.trim() || null,
          invoice_no: stockInvoice.trim() || null,
          notes: stockNotes.trim() || null,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        alert(
          `✓ Inventory & Investment Added!\n• Product: ${data.product_name || 'Material'}\n• Added: +${data.quantity_added} ${data.measurement_unit || stockMeasurementUnit}\n• Total Investment: ₹${(data.total_investment_inr || 0).toFixed(2)}`
        );
        setShowAddStockModal(false);
        setStockProductName('');
        setStockPurchasedQty('');
        setStockTotalInvestment('');
        setStockScrapSplitGrams('');
        setStockUnitCost('');
        setStockSupplier('');
        setStockInvoice('');
        setStockNotes('');
        loadAllData();
      } else {
        alert(data.error || 'Failed to add inventory');
      }
    } catch {
      alert('Network error while saving inventory');
    } finally {
      setSavingStock(false);
    }
  };

  // ==========================================================================
  // SCRAP INVENTORY SALE
  // ==========================================================================
  const openSellScrapModal = (entry?: ScrapSaleRecord) => {
    if (entry) {
      setScrapSaleEntryId(entry.id);
      setScrapSaleVariantId(entry.material_variant_id || '');
      setScrapSaleItemLabel(`${entry.item_name} (${entry.category || 'MATERIAL'})`);
      setScrapSaleUnit(entry.unit || 'KG');
      setScrapSaleMaxQty(entry.quantity_display || entry.quantity_kg || 0);
      setScrapSaleQtyKg(String(entry.quantity_display || entry.quantity_kg || ''));
    } else {
      const availMat = scrapSummary.find((m) => m.unsold_scrap > 0);
      setScrapSaleEntryId('');
      setScrapSaleVariantId(availMat?.material_variant_id || '');
      setScrapSaleItemLabel(availMat ? `${availMat.material_name} (${availMat.category})` : '');
      setScrapSaleUnit(availMat?.unit || 'KG');
      setScrapSaleMaxQty(availMat?.unsold_scrap || 0);
      setScrapSaleQtyKg(availMat ? String(availMat.unsold_scrap) : '');
    }
    setScrapSaleAmountInr('');
    setScrapSaleNotes('');
    setShowScrapSaleModal(true);
  };

  const handleRecordScrapSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapSaleQtyKg || !scrapSaleAmountInr) {
      alert('Please enter scrap quantity and selling amount (₹).');
      return;
    }

    setSavingScrapSale(true);
    try {
      const response = await fetch('/api/admin/scrap-sale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scrap_entry_id: scrapSaleEntryId || undefined,
          material_variant_id: scrapSaleVariantId || undefined,
          quantity: parseFloat(scrapSaleQtyKg),
          total_amount: parseFloat(scrapSaleAmountInr),
          notes: scrapSaleNotes.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        alert(`✓ Scrap sold for ₹${scrapSaleAmountInr} and recorded in inventory ledger.`);
        setShowScrapSaleModal(false);
        setScrapSaleEntryId('');
        setScrapSaleQtyKg('');
        setScrapSaleAmountInr('');
        setScrapSaleNotes('');
        loadAllData();
      } else {
        alert(data.error || 'Failed to record scrap sale');
      }
    } catch {
      alert('Network error while recording scrap sale');
    } finally {
      setSavingScrapSale(false);
    }
  };

  // ==========================================================================
  // WORKER MANAGEMENT HANDLERS (Create, Block/Unblock, Delete)
  // ==========================================================================
  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName.trim() || !newWorkerPassword.trim()) {
      alert('Please enter both Worker Name and Password.');
      return;
    }
    setCreatingWorker(true);
    try {
      const res = await fetch('/api/admin/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newWorkerName.trim(),
          password: newWorkerPassword.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✓ Worker account "${newWorkerName.trim()}" created successfully!`);
        setNewWorkerName('');
        setNewWorkerPassword('');
        loadAllData();
      } else {
        alert(data.error || 'Failed to create worker');
      }
    } catch {
      alert('Network error creating worker');
    } finally {
      setCreatingWorker(false);
    }
  };

  const handleToggleBlockWorker = async (worker: WorkerAccount) => {
    setWorkerActionLoading(worker.id);
    try {
      const res = await fetch('/api/admin/workers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: worker.id,
          is_active: !worker.is_active,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        loadAllData();
      } else {
        alert(data.error || 'Failed to update worker status');
      }
    } catch {
      alert('Network error updating worker');
    } finally {
      setWorkerActionLoading(null);
    }
  };

  const handleDeleteWorker = async (worker: WorkerAccount) => {
    setWorkerActionLoading(worker.id);
    try {
      const res = await fetch(`/api/admin/workers?id=${encodeURIComponent(worker.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        loadAllData();
      } else {
        alert(data.error || 'Failed to delete worker');
      }
    } catch {
      alert('Network error deleting worker');
    } finally {
      setWorkerActionLoading(null);
    }
  };

  const handleDeleteScrapEntry = async (entryId: string) => {
    try {
      const res = await fetch(`/api/admin/scrap-sale?id=${encodeURIComponent(entryId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        loadAllData();
      }
    } catch {
      alert('Failed to delete scrap entry');
    }
  };

  const handleCreateMasterProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMasterProductName.trim()) return;
    setCreatingMasterProduct(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMasterProductName.trim(),
          frame_formula_type: newMasterFormula,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✓ Product "${newMasterProductName.trim()}" added to catalog!`);
        setNewMasterProductName('');
        loadAllData();
      } else {
        alert(data.error || 'Failed to add product');
      }
    } catch {
      alert('Network error adding product');
    } finally {
      setCreatingMasterProduct(false);
    }
  };

  const handleSaveBomWeight = async (variantId: string, fallbackWeight: number) => {
    const rawVal = bomEdits[variantId] !== undefined ? bomEdits[variantId] : String(fallbackWeight ?? 0);
    const numBom = parseFloat(rawVal);
    if (isNaN(numBom) || numBom < 0) {
      alert('Please enter a valid non-negative BOM Weight / Foot (g/ft).');
      return;
    }
    setSavingBomId(variantId);
    try {
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: variantId,
          bom_weight_per_foot_grams: numBom,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        loadAllData();
      } else {
        alert(data.error || 'Failed to update BOM Weight / Foot');
      }
    } catch {
      alert('Network error updating BOM Weight / Foot');
    } finally {
      setSavingBomId(null);
    }
  };

  const handleDeleteMaterialVariant = async (v: InventoryItem) => {
    const targetId = v.id || v.material_variant_id;
    if (!targetId) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove "${v.material_name}" from inventory? This item will be removed from your catalog and stock lists.`
    );
    if (!confirmed) return;

    setDeletingVariantId(targetId);
    try {
      const res = await fetch(`/api/inventory?id=${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        await loadAllData();
      } else {
        alert(data.error || 'Failed to remove material item');
      }
    } catch {
      alert('Network error while removing material item');
    } finally {
      setDeletingVariantId(null);
    }
  };

  const handleDeleteProduct = async (p: ProductMaster) => {
    if (!p.id) return;
    const confirmed = window.confirm(
      `Are you sure you want to remove "${p.name}" from the product catalog? It will no longer appear in the bill generation dropdown.`
    );
    if (!confirmed) return;

    setDeletingProductId(p.id);
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        await loadAllData();
      } else {
        alert(data.error || 'Failed to remove product');
      }
    } catch {
      alert('Network error while removing product');
    } finally {
      setDeletingProductId(null);
    }
  };

  // Filtered bills with search, status, and payment filters
  const filteredAllBills = allBills.filter((bill) => {
    const matchesStatus = billStatusFilter === 'ALL' || bill.status === billStatusFilter;
    const f = getBillFinancials(bill);
    const matchesPayment =
      billPaymentFilter === 'ALL' ||
      (billPaymentFilter === 'DUE' && f.balanceDue > 0) ||
      (billPaymentFilter === 'PAID' && f.balanceDue <= 0);

    const q = billSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      bill.bill_number.toLowerCase().includes(q) ||
      bill.customer_name.toLowerCase().includes(q) ||
      bill.product_name.toLowerCase().includes(q) ||
      bill.worker_username.toLowerCase().includes(q) ||
      (bill.invoice_details?.party_address && String(bill.invoice_details.party_address).toLowerCase().includes(q)) ||
      (bill.invoice_details?.party_gstin && String(bill.invoice_details.party_gstin).toLowerCase().includes(q)) ||
      (bill.invoice_details?.vehicle_number && String(bill.invoice_details.vehicle_number).toLowerCase().includes(q));

    return matchesStatus && matchesPayment && matchesSearch;
  });

  // Customer Statement Rollup Summary (Calculates aggregate financials across matching bills)
  const customerStatementSummary = useMemo(() => {
    let totalBilled = 0;
    let totalCash = 0;
    let totalOnline = 0;
    let totalBalanceDue = 0;
    let dueCount = 0;
    let paidCount = 0;

    filteredAllBills.forEach((b) => {
      const f = getBillFinancials(b);
      totalBilled += f.finalTotal;
      totalCash += f.cashAmount;
      totalOnline += f.onlineAmount;
      totalBalanceDue += f.balanceDue;
      if (f.balanceDue > 0) dueCount++;
      else paidCount++;
    });

    return {
      totalBilled,
      totalCash,
      totalOnline,
      totalBalanceDue,
      dueCount,
      paidCount,
      count: filteredAllBills.length,
    };
  }, [filteredAllBills]);

  // Filtered inventory
  const filteredInventory = inventory.filter((item) =>
    !inventorySearch.trim() ||
    item.material_name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
    item.category.toLowerCase().includes(inventorySearch.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col items-center justify-center text-slate-600 dark:text-slate-300">
        <RefreshCw className="w-10 h-10 text-[#006EC4] animate-spin mb-4" />
        <p className="text-sm font-medium tracking-wide">Loading Enterprise ERP Master Engine...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Left Sidebar — Figma PNG 5 Soft Pastel Sky-Blue Navigation */}
      <aside className="hidden lg:flex w-[256px] shrink-0 self-stretch min-h-[calc(100vh-1.5rem)] rounded-[24px] bg-[#D6E8F8] dark:bg-[#111C33] m-3 mr-0 select-none">
        <div className="sticky top-3 flex flex-col justify-between p-5 h-[calc(100vh-1.5rem)] w-full">
          <div>
            <div className="flex items-center gap-3 px-2 pt-1 pb-7">
              <ImsCubeLogo className="w-8 h-9 shrink-0" />
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white block leading-none">
                  Inventory
                </span>
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 block mt-0.5">
                  STEELCRAFT ERP v2.0
                </span>
              </div>
            </div>

            <nav className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-15rem)] scrollbar-none">
              <button
                onClick={() => handleTabChange('dashboard')}
                className={`w-full relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-[#006EC4] text-white font-semibold shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'dashboard' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-white" />
                )}
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>Dashboard Overview</span>
              </button>

              <button
                onClick={() => handleTabChange('generate')}
                className={`w-full relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'generate'
                    ? 'bg-[#006EC4] text-white font-semibold shadow-sm'
                    : 'bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25 hover:bg-[#D6E8F8] font-semibold'
                }`}
              >
                {activeTab === 'generate' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-white" />
                )}
                <Plus className="w-4 h-4 shrink-0" />
                <span>Generate Bill</span>
              </button>

              <button
                onClick={() => handleTabChange('queue')}
                className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'queue'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'queue' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <span className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Approval Queue</span>
                </span>
                {pendingBills.length > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#006EC4] text-white">
                    {pendingBills.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleTabChange('inventory')}
                className={`w-full relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'inventory'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'inventory' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <Box className="w-4 h-4 shrink-0" />
                <span>ERP Inventory &amp; Ledger</span>
              </button>

              <button
                onClick={() => handleTabChange('history')}
                className={`w-full relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'history'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'history' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <FileText className="w-4 h-4 shrink-0" />
                <span>Production Bills History</span>
              </button>

              <button
                onClick={() => handleTabChange('workers')}
                className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'workers'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'workers' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <span className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>Worker Management</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {workers.length}
                </span>
              </button>

              <button
                onClick={() => handleTabChange('masters')}
                className={`w-full relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                  activeTab === 'masters'
                    ? 'bg-[#C1DCF5] dark:bg-sky-900/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#C9E2F7]/60 dark:hover:bg-slate-800/60 font-medium'
                }`}
              >
                {activeTab === 'masters' && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#006EC4] dark:bg-sky-400" />
                )}
                <Layers className="w-4 h-4 shrink-0" />
                <span>BOM &amp; Product Masters</span>
              </button>
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#BFD8EE] dark:border-slate-800 shrink-0">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out ({currentUser?.username || 'Admin'})</span>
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
        {/* Top Greeting Header — Figma PNG 5 */}
        <header className="border-b border-slate-200/70 dark:border-slate-800 bg-[#F8FAFC]/90 dark:bg-[#0B1120]/90 backdrop-blur sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden shrink-0">
                <ImsCubeLogo className="w-7 h-8" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                  <span>Hello {currentUser?.username || 'Admin'}</span>
                  <span role="img" aria-label="wave">👋</span>
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  Executive Production &amp; Inventory Gateway • Vishawkarma Steel Udyog
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Quick Generate Bill button for Mobile & Tablet */}
              <button
                type="button"
                onClick={() => handleTabChange('generate')}
                className={`lg:hidden px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95 ${
                  activeTab === 'generate'
                    ? 'bg-[#005A9E] text-white ring-2 ring-[#006EC4]/50'
                    : 'bg-[#006EC4] hover:bg-[#005A9E] text-white'
                }`}
                title="Generate New Bill"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden xs:inline sm:inline">Generate Bill</span>
                <span className="xs:hidden sm:hidden">Bill</span>
              </button>

              <button
                onClick={loadAllData}
                disabled={refreshing}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white dark:bg-[#152036] hover:border-[#006EC4] text-slate-600 dark:text-slate-300 transition border border-slate-200 dark:border-slate-800 flex items-center gap-1.5 text-xs font-medium shadow-sm"
                title="Refresh all metrics"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#006EC4]' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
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
                  {(currentUser?.username || 'AD').slice(0, 2)}
                </div>
                <div className="text-left pr-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{currentUser?.username || 'Admin'}</div>
                  <div className="text-[10px] text-slate-400 leading-tight">Store Manager</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="lg:hidden p-2 rounded-xl bg-white dark:bg-[#152036] hover:text-red-500 text-slate-500 border border-slate-200 dark:border-slate-800 transition"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Horizontal Scrollable Tab Bar (Visible on all screens below lg) */}
          <div className="flex lg:hidden max-w-7xl mx-auto px-3 sm:px-6 gap-1.5 overflow-x-auto py-2 scrollbar-none border-t border-slate-200/60 dark:border-slate-800/60 bg-white/50 dark:bg-slate-900/40">
            <button
              onClick={() => handleTabChange('dashboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
                activeTab === 'dashboard'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => handleTabChange('generate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
                activeTab === 'generate'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25'
              }`}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Generate Bill</span>
            </button>
            <button
              onClick={() => handleTabChange('queue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
                activeTab === 'queue'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <span>Approval Queue</span>
              {pendingBills.length > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'queue' ? 'bg-white text-[#006EC4]' : 'bg-[#006EC4] text-white'}`}>
                  {pendingBills.length}
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('inventory')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === 'inventory'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              ERP Inventory &amp; Ledger
            </button>
            <button
              onClick={() => handleTabChange('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === 'history'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Production Bills
            </button>
            <button
              onClick={() => handleTabChange('scrap')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === 'scrap'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Workshop Scrap
            </button>
            <button
              onClick={() => handleTabChange('workers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === 'workers'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Workers ({workers.length})
            </button>
            <button
              onClick={() => handleTabChange('masters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeTab === 'masters'
                  ? 'bg-[#006EC4] text-white shadow-sm'
                  : 'bg-white dark:bg-[#152036] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
              }`}
            >
              BOM &amp; Masters
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 sm:pb-8 space-y-5 sm:space-y-6">

        {/* Tab Content Destination Anchor */}
        <div id="tab-content" ref={tabContentRef} className="scroll-mt-24 sm:scroll-mt-20" />

        {/* TAB 0: DASHBOARD & STOCK OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Header banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-[#006EC4]" />
                  Executive Dashboard &amp; Stock Overview
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time factory metrics, financial summaries, and inventory health.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleTabChange('generate')}
                  className="px-3.5 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generate Bill</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStockModal(true)}
                  className="px-3.5 py-2 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
                >
                  <Box className="w-3.5 h-3.5 text-[#006EC4]" />
                  <span>Add Stock</span>
                </button>
              </div>
            </div>

            {/* Executive KPI Overview Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Investment &amp; Stock</span>
                  <div className="w-9 h-9 rounded-xl bg-[#FFF4E5] dark:bg-amber-950/70 text-amber-500 flex items-center justify-center">
                    <Box className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                  ₹{(stats?.total_investment_inr || stats?.total_inventory_valuation || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                  <span>{(stats?.total_metal_kg || 0).toFixed(1)} kg Metal Stock</span>
                  {stats && stats.low_stock_count > 0 && (
                    <span className="text-amber-500 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {stats.low_stock_count} Low
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Revenue</span>
                  <div className="w-9 h-9 rounded-xl bg-[#E6F7FF] dark:bg-sky-950/70 text-[#06B6D4] flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                  ₹{((stats?.official_total_revenue_inr || 0) + (stats?.scrap_sale_revenue_inr || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                  <span>Bills: ₹{(stats?.official_total_revenue_inr || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  <span className="text-amber-500 font-mono font-medium">Scrap: ₹{(stats?.scrap_sale_revenue_inr || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Today&apos;s Purchases</span>
                  <div className="w-9 h-9 rounded-xl bg-[#F3EFFE] dark:bg-purple-950/70 text-[#8B5CF6] flex items-center justify-center">
                    <ArrowDownRight className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                  ₹{(stats?.today_purchases_inr || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                  <span>{stats?.today_receipts_count || 0} Stock Receipts Today</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Verified</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Review</span>
                  <div className="w-9 h-9 rounded-xl bg-[#E6F9F0] dark:bg-emerald-950/70 text-emerald-500 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-bold tracking-tight text-[#006EC4] dark:text-sky-400 font-mono">
                  {pendingBills.length}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                  <span>Awaiting Admin Review</span>
                  <button
                    type="button"
                    onClick={() => handleTabChange('queue')}
                    className="text-[#006EC4] dark:text-sky-400 font-medium hover:underline"
                  >
                    Open Queue →
                  </button>
                </div>
              </div>
            </div>

            {/* Warehouse Stock Snapshot & Activity Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Box className="w-4 h-4 text-[#006EC4]" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Warehouse Materials Snapshot</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('inventory')}
                    className="text-xs text-[#006EC4] dark:text-sky-400 hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>View All Inventory</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {inventory.slice(0, 6).map((item, idx) => {
                    const isLow = item.base_unit === 'GRAM' ? item.current_stock <= 2000 : item.current_stock <= 5;
                    const stockStr = item.base_unit === 'GRAM'
                      ? `${(item.current_stock / 1000).toFixed(1)} kg`
                      : `${item.current_stock} ${item.base_unit}`;

                    return (
                      <div key={item.id || idx} className="p-3 bg-[#F8FAFC] dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                        <div className="min-w-0 pr-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/20 uppercase">
                            {item.category}
                          </span>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 truncate">{item.material_name}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold font-mono text-slate-900 dark:text-white">{stockStr}</p>
                          <span className={`text-[10px] font-medium ${isLow ? 'text-amber-500 font-semibold' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-500" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Order Queue Status</h3>
                    </div>
                    {pendingBills.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white animate-pulse">
                        {pendingBills.length} Action Needed
                      </span>
                    )}
                  </div>

                  <div className="py-4 text-center">
                    <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                      {pendingBills.length}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {pendingBills.length === 0
                        ? 'All worker bills have been approved and reconciled.'
                        : 'Bills waiting for verification & inventory deduction.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleTabChange('queue')}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#006EC4] hover:bg-[#005A9E] text-white text-xs font-semibold transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>Go to Approval Queue</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange('history')}
                    className="w-full py-2 px-4 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition flex items-center justify-center gap-2"
                  >
                    <span>View Commercial Bills ({allBills.length})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: APPROVAL QUEUE */}
        {activeTab === 'queue' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#006EC4]" />
                  Pending Bills Queue
                </h2>
                <p className="text-xs text-slate-400">
                  Review production bills submitted by workers and approve or reject them.
                </p>
              </div>
              <div className="text-xs text-[#006EC4] dark:text-sky-300 bg-[#EEF5FC] dark:bg-sky-950/60 px-3.5 py-1.5 rounded-full border border-[#006EC4]/30 font-medium flex items-center gap-2">
                <span className="font-bold">{pendingBills.length}</span> pending verification
              </div>
            </div>

            {pendingBills.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card">
                <div className="w-12 h-12 rounded-2xl bg-[#E6F9F0] dark:bg-emerald-950/60 text-emerald-500 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Nothing found — Queue is clear</h3>
                <p className="text-xs text-slate-400 mt-1">All worker submitted bills have been routed and processed.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {pendingBills.map((bill, bIdx) => {
                  let metalWeightKg = 0;
                  bill.items?.forEach((item) => {
                    if (item.category === 'COIL' || item.category === 'PIPE') {
                      metalWeightKg += parseFloat(item.actual_quantity_consumed?.toString() || '0') / 1000.0;
                    }
                  });

                  return (
                    <div
                      key={bill.id ? `${bill.id}-${bIdx}` : `pending-bill-${bIdx}`}
                      className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 hover:border-[#006EC4]/50 transition space-y-4 shadow-ims-card"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] border border-[#006EC4]/20">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white text-base">#{bill.bill_number}</span>
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#EEF5FC] dark:bg-sky-950/50 text-[#006EC4] dark:text-sky-300 font-medium border border-[#006EC4]/25">
                                {bill.product_name}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-400 mt-0.5">
                              <span>Customer: <strong className="text-slate-700 dark:text-slate-200">{bill.customer_name}</strong></span>
                              <span>•</span>
                              <span>Worker: <strong className="text-[#006EC4] dark:text-sky-400">@{bill.worker_username}</strong></span>
                              <span>•</span>
                              <span>{new Date(bill.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>


                        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                          <div className="text-right">
                            <div className="text-xs text-slate-400">Total (GST Inc.)</div>
                            <div className="text-lg font-bold text-slate-900 dark:text-white">
                              ₹{parseFloat(bill.final_total_inr?.toString() || '0').toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openAndPrintTaxInvoice(bill, 'Duplicate Copy')}
                            className="px-3.5 py-2 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium text-xs flex items-center gap-1.5 transition"
                            title="Preview / Print Tax Invoice"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#006EC4]" />
                            <span>View Invoice</span>
                          </button>
                          <button
                            onClick={() => openDecisionModal(bill)}
                            className="px-4 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs tracking-wide shadow-sm transition"
                          >
                            Review &amp; Decide
                          </button>
                        </div>
                      </div>

                      {/* Line items preview */}
                      <div className="bg-[#F8FAFC] dark:bg-slate-950/60 rounded-xl p-3.5 border border-slate-200/80 dark:border-slate-800/60">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5 flex items-center justify-between">
                          <span>CONSUMED MATERIALS BREAKDOWN</span>
                          <span className="font-mono text-[#006EC4] dark:text-sky-400 font-bold">
                            Total Metal: {metalWeightKg.toFixed(3)} kg
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {bill.items?.map((item, iIdx) => (
                            <div
                              key={item.id ? `${item.id}-${iIdx}` : `preview-item-${bIdx}-${iIdx}`}
                              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs flex flex-col justify-between"
                            >
                              <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                                <span>{item.material_name}</span>
                                <span className="text-slate-400 font-mono text-[11px]">{item.category}</span>
                              </div>
                              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                                <span>
                                  {item.input_length && item.input_breadth
                                    ? `${item.input_length}' × ${item.input_breadth}' (${item.calculated_feet} ft)`
                                    : 'Direct'}
                                </span>
                                <span className="text-[#006EC4] dark:text-sky-400 font-bold font-mono">
                                  {item.unit === 'GRAM'
                                    ? `${(item.actual_quantity_consumed / 1000).toFixed(2)} kg`
                                    : `${item.actual_quantity_consumed} ${item.unit}`}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}


        {/* TAB 2: INVENTORY & AUDIT LEDGER */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Box className="w-5 h-5 text-[#006EC4]" />
                  ERP Official Stock &amp; Append-Only Ledger
                </h2>
                <p className="text-xs text-slate-400">
                  Real-time stock valuation and verifiable transaction audit trails. All stock movements derive from <span className="font-mono text-[#006EC4] dark:text-sky-400">inventory_ledger</span>.
                </p>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={() => setShowAddStockModal(true)}
                  className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  Add Stock Receipt
                </button>
                <button
                  onClick={() => openSellScrapModal()}
                  className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-medium text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition"
                >
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  Sell Scrap
                </button>
              </div>
            </div>

            {/* Live Stock Variant Cards */}
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Live Material Stock Levels</h3>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Search Item..."
                    className="w-full bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-700 rounded-[10px] pl-9 pr-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#006EC4] shadow-sm"
                  />
                </div>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredInventory.map((item, itemIdx) => {
                  const stockDisplay =
                    item.base_unit === 'GRAM'
                      ? `${(item.current_stock / 1000).toFixed(2)} kg`
                      : `${item.current_stock} ${item.base_unit}`;

                  const isLow = item.base_unit === 'GRAM' ? item.current_stock <= 2000 : item.current_stock <= 5;

                  return (
                    <div
                      key={item.id ? `${item.id}-${itemIdx}` : `inv-item-${itemIdx}`}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 hover:border-[#006EC4]/50 transition flex flex-col justify-between shadow-ims-card"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25 uppercase tracking-wider">
                            {item.category}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-2">{item.material_name}</h4>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isLow ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                              Low Stock
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                              In Stock
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterialVariant(item)}
                            disabled={deletingVariantId === (item.id || item.material_variant_id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition disabled:opacity-50"
                            title={`Remove "${item.material_name}" from inventory`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase">Total Stock</div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                            {parseFloat((item.total_stock_display ?? item.current_stock_display ?? 0).toString()).toFixed(2)} {item.display_unit || item.base_unit}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-[10px] text-slate-400 uppercase">Used Stock</div>
                          <div className="font-semibold text-[#006EC4] dark:text-sky-400 font-mono">
                            {parseFloat((item.normal_used_stock_display ?? item.used_stock_display ?? 0).toString()).toFixed(2)} {item.display_unit || item.base_unit}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-[10px] text-slate-400 uppercase">Scrap</div>
                          <div className="font-semibold text-amber-500 font-mono">
                            {parseFloat((item.secret_used_stock_display ?? 0).toString()).toFixed(2)} {item.display_unit || item.base_unit}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400 uppercase">Remaining</div>
                          <div className="font-bold text-slate-900 dark:text-white text-sm font-mono">{stockDisplay}</div>
                        </div>
                      </div>
                      <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-mono">
                          Pending Alloc: <b className="text-amber-600 dark:text-amber-300">{parseFloat(item.allocated_stock_display?.toString() || '0').toFixed(2)} {item.display_unit || item.base_unit}</b>
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                          Inv: ₹{parseFloat((item.total_investment_inr ?? item.stock_valuation_inr)?.toString() || '0').toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>


            {/* WORKSHOP SCRAP INVENTORY & SCRAP SALES (INSIDE INVENTORY TAB) */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-500" />
                    Workshop Scrap Inventory &amp; Scrap Sales
                  </h3>
                  <p className="text-xs text-slate-400">
                    Scrap stock recorded in the database. Click &ldquo;Sell Scrap&rdquo; to enter the sold amount (₹) and store it in the database.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3.5 py-1.5 rounded-full bg-[#E6F9F0] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold">
                    Scrap Sold Revenue: ₹{scrapTotals.total_sold_revenue_inr.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                  {unsoldScrap.length > 0 && (
                    <button
                      onClick={() => openSellScrapModal()}
                      className="px-4 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      Sell Scrap
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F4F6F9] dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-amber-400">Available Scrap Stock</span>
                    <span className="text-[11px] font-mono text-slate-500">{unsoldScrap.length} entries</span>
                  </div>
                  <div className="overflow-x-auto max-h-64 overflow-y-auto ims-scrollbar">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F8FAFC] dark:bg-slate-900 text-slate-500 dark:text-slate-400 uppercase text-[10px] border-b border-slate-200/80 dark:border-slate-800">
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Material</th>
                          <th className="px-3 py-2.5">Approved By</th>
                          <th className="px-3 py-2.5 text-right">Scrap Qty</th>
                          <th className="px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                        {unsoldScrap.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3 py-6 text-center text-slate-400 font-sans">No unsold scrap in stock.</td>
                          </tr>
                        ) : (
                          unsoldScrap.map((entry, uIdx) => (
                            <tr key={entry.id ? `${entry.id}-${uIdx}` : `unsold-${uIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="px-3 py-2.5 text-slate-500 font-sans whitespace-nowrap">{new Date(entry.created_at).toLocaleDateString()}</td>
                              <td className="px-3 py-2.5 font-sans font-medium text-slate-900 dark:text-white">{entry.item_name}</td>
                              <td className="px-3 py-2.5 font-sans text-[#006EC4] dark:text-sky-400">
                                @{entry.created_by || 'admin'}
                              </td>
                              <td className="px-3 py-2.5 text-right font-bold text-amber-600 dark:text-amber-400">
                                {(entry.quantity_display ?? entry.quantity_kg).toFixed(2)} {entry.unit || 'KG'}
                              </td>
                              <td className="px-3 py-2.5 text-right font-sans">
                                <button onClick={() => openSellScrapModal(entry)} className="px-3 py-1 rounded-lg bg-[#006EC4] hover:bg-[#005A9E] text-white text-[11px] font-medium transition">
                                  Sell Scrap
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F4F6F9] dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-emerald-400">Sold Scrap History</span>
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{scrapSales.length} sold</span>
                  </div>
                  <div className="overflow-x-auto max-h-64 overflow-y-auto ims-scrollbar">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F8FAFC] dark:bg-slate-900 text-slate-500 dark:text-slate-400 uppercase text-[10px] border-b border-slate-200/80 dark:border-slate-800">
                        <tr>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Material</th>
                          <th className="px-3 py-2.5 text-right">Qty Sold</th>
                          <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                        {scrapSales.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-3 py-6 text-center text-slate-400 font-sans">No scrap sold yet.</td>
                          </tr>
                        ) : (
                          scrapSales.map((sale, sIdx) => (
                            <tr key={sale.id ? `${sale.id}-${sIdx}` : `sale-${sIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="px-3 py-2.5 text-slate-500 font-sans whitespace-nowrap">{new Date(sale.created_at).toLocaleDateString()}</td>
                              <td className="px-3 py-2.5 font-sans font-medium text-slate-900 dark:text-slate-200">{sale.item_name}</td>
                              <td className="px-3 py-2.5 text-right text-amber-600 dark:text-amber-400">
                                {(sale.quantity_display ?? sale.quantity_kg).toFixed(2)} {sale.unit || 'KG'}
                              </td>
                              <td className="px-3 py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                ₹{sale.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>


            {/* Audit Ledger History Table — Figma PNG 8 Data Table Card */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Append-Only Inventory Ledger (Recent 100 Transactions)</h3>
                  <p className="text-xs text-slate-400">Verifiable transactional record of purchases, consumptions, and scrap sales.</p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800 ims-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F6F9] dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 font-semibold text-xs border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                      <th className="px-3.5 py-3">Date &amp; Time</th>
                      <th className="px-3.5 py-3">Material</th>
                      <th className="px-3.5 py-3">Type</th>
                      <th className="px-3.5 py-3 text-right">Delta</th>
                      <th className="px-3.5 py-3 text-right">Unit Rate</th>
                      <th className="px-3.5 py-3">Supplier / Invoice</th>
                      <th className="px-3.5 py-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                    {ledgerHistory.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-sans">
                          Nothing found — No ledger transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      ledgerHistory.map((entry, eIdx) => {
                        const delta = parseFloat(entry.quantity_delta?.toString() || '0');
                        const isPositive = delta > 0;
                        const deltaFormatted =
                          entry.base_unit === 'GRAM'
                            ? `${(delta / 1000).toFixed(2)} kg`
                            : `${delta} ${entry.base_unit}`;

                        return (
                          <tr key={entry.id ? `${entry.id}-${eIdx}` : `ledger-${eIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                            <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 font-sans whitespace-nowrap">
                              {new Date(entry.created_at).toLocaleString()}
                            </td>
                            <td className="px-3.5 py-2.5 font-sans font-medium text-slate-900 dark:text-slate-200">
                              {entry.material_name}
                            </td>
                            <td className="px-3.5 py-2.5 font-sans">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  entry.transaction_type === 'PURCHASE_RECEIPT'
                                    ? 'bg-[#EEF5FC] text-[#006EC4] border border-[#006EC4]/25 dark:bg-sky-950/60 dark:text-sky-300'
                                    : entry.transaction_type === 'BILL_CONSUMPTION'
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400'
                                    : 'bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400'
                                }`}
                              >
                                {entry.transaction_type}
                              </span>
                            </td>
                            <td className={`px-3.5 py-2.5 text-right font-bold ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {isPositive ? `+${deltaFormatted}` : deltaFormatted}
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-slate-700 dark:text-slate-300">
                              ₹{parseFloat(entry.unit_cost_inr?.toString() || '0').toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400">
                              {entry.supplier_name ? `${entry.supplier_name} (${entry.invoice_no || 'No Inv'})` : '-'}
                            </td>
                            <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400 max-w-xs truncate" title={entry.notes || ''}>
                              {entry.notes || '-'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}


        {/* TAB 3: BILLS HISTORY — Customer Ledger & AR Statement */}
        {activeTab === 'history' && (
          <div className="bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-ims-card space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#006EC4]" />
                  Official ERP Production Bills &amp; Customer Ledger
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Complete customer ledger, Cash / Online collection tracking, and outstanding balance statement.
                </p>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 sm:w-64">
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
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    All Status
                  </button>
                  <button
                    onClick={() => setBillStatusFilter('APPROVED')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billStatusFilter === 'APPROVED'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Approved
                  </button>
                  <button
                    onClick={() => setBillStatusFilter('REJECTED')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billStatusFilter === 'REJECTED'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Rejected
                  </button>
                </div>

                {/* Payment Filter Pills */}
                <div className="inline-flex items-center gap-1 bg-[#F4F6F9] dark:bg-slate-900 p-1 rounded-[10px] border border-slate-200/80 dark:border-slate-800 text-xs shrink-0 self-start sm:self-auto">
                  <button
                    onClick={() => setBillPaymentFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition ${
                      billPaymentFilter === 'ALL'
                        ? 'bg-[#006EC4] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                    <span>✕ Clear Customer Search</span>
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
                      {customerStatementSummary.totalBalanceDue > 0 ? 'Total Outstanding Due' : 'Customer Account Balance'}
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

            {/* Desktop Table View (Hidden on mobile phones, visible on md and up) */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800 ims-scrollbar">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F4F6F9] dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 font-semibold text-xs border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="px-3.5 py-3">Bill # &amp; Date</th>
                    <th className="px-3.5 py-3">Customer &amp; Item Built</th>
                    <th className="px-3.5 py-3 text-right">Bill Total</th>
                    <th className="px-3.5 py-3 text-right">Cash Paid</th>
                    <th className="px-3.5 py-3 text-right">Online / UPI</th>
                    <th className="px-3.5 py-3 text-right">Balance Due</th>
                    <th className="px-3.5 py-3 text-center">Status</th>
                    <th className="px-3.5 py-3 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                  {filteredAllBills.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-slate-400 font-sans">
                        Nothing found — No official bills match the selected customer/filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAllBills.map((bill, bIdx) => {
                      const f = getBillFinancials(bill);

                      return (
                        <tr key={bill.id ? `${bill.id}-${bIdx}` : `history-bill-${bIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            <span className="font-bold text-[#006EC4] dark:text-sky-400 block">
                              #{bill.bill_number}
                            </span>
                            <span className="text-[11px] text-slate-400 font-sans block mt-0.5">
                              {new Date(bill.created_at).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            <span className="font-sans font-bold text-slate-900 dark:text-white block">
                              {bill.customer_name}
                            </span>
                            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block mt-0.5">
                              {bill.product_name}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap">
                            <span className="font-bold text-slate-900 dark:text-white text-xs block">
                              ₹{f.finalTotal.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-400 font-sans block">
                              GST ({bill.gst_rate}%)
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap font-bold text-emerald-600 dark:text-emerald-400">
                            {f.cashAmount > 0 ? `₹${f.cashAmount.toFixed(2)}` : <span className="text-slate-300 dark:text-slate-600 font-normal">-</span>}
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap font-bold text-sky-600 dark:text-sky-400">
                            {f.onlineAmount > 0 ? `₹${f.onlineAmount.toFixed(2)}` : <span className="text-slate-300 dark:text-slate-600 font-normal">-</span>}
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap">
                            <span className={`font-bold block ${f.balanceDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              ₹{f.balanceDue.toFixed(2)}
                            </span>
                            <span className={`inline-block px-1.5 py-0.2 text-[9px] rounded font-sans font-bold uppercase mt-0.5 ${
                              f.balanceDue > 0
                                ? 'bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-950/40'
                                : 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/40'
                            }`}>
                              {f.balanceDue > 0 ? 'Due' : 'Cleared ✓'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-center font-sans whitespace-nowrap">
                            <div className="flex flex-col items-center gap-1">
                              {bill.status === 'APPROVED' ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400">
                                  Approved
                                </span>
                              ) : bill.status === 'REJECTED' ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400">
                                  Rejected
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400">
                                  Pending
                                </span>
                              )}
                              {bill.decided_by_username && (
                                <span className="text-[10px] text-slate-400 font-mono">
                                  @{bill.decided_by_username}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setInspectBill(bill);
                                  setShowInspectModal(true);
                                }}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-[#006EC4] transition"
                                title="Inspect bill details & payment split"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {bill.status === 'APPROVED' && (
                                <button
                                  onClick={() => openAndPrintTaxInvoice(bill, 'Duplicate Copy')}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#006EC4] hover:bg-[#005A9E] text-white font-sans font-medium text-[11px] flex items-center gap-1 shadow-xs transition"
                                  title="Download / Print Vishawkarma Steel Udyog Tax Invoice"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Invoice</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (Visible on phones below md, hides the wide table) */}
            <div className="md:hidden space-y-3">
              {filteredAllBills.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  Nothing found — No bills match the selected customer/filter.
                </div>
              ) : (
                filteredAllBills.map((bill, bIdx) => {
                  const f = getBillFinancials(bill);

                  return (
                    <div
                      key={bill.id ? `mob-${bill.id}-${bIdx}` : `mob-bill-${bIdx}`}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3"
                    >
                      {/* Card Header: Bill # and Status */}
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#006EC4] dark:text-sky-400 font-mono text-xs">
                            #{bill.bill_number}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            bill.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/40'
                              : bill.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/40'
                              : 'bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-950/40'
                          }`}>
                            {bill.status}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {new Date(bill.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Customer & Product details */}
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-xs">{bill.customer_name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{bill.product_name}</p>
                      </div>

                      {/* 3-Cell Financial Breakdown Strip */}
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 text-xs font-mono">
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
                            C:₹{f.cashAmount.toFixed(0)} | U:₹{f.onlineAmount.toFixed(0)}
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
                            {f.balanceDue > 0 ? 'Pending' : 'Cleared ✓'}
                          </span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => {
                            setInspectBill(bill);
                            setShowInspectModal(true);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                        {bill.status === 'APPROVED' && (
                          <button
                            onClick={() => openAndPrintTaxInvoice(bill, 'Duplicate Copy')}
                            className="px-3 py-1.5 rounded-lg bg-[#006EC4] hover:bg-[#005A9E] text-white text-xs font-medium transition flex items-center gap-1 shadow-xs"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Tax Invoice</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}


        {/* TAB GENERATE BILL: Manufacturing Production Order Form */}
        {activeTab === 'generate' && (
          <form onSubmit={handleSubmitAdminBill} onKeyDown={handleFormKeyDownAdvance} className="max-w-4xl mx-auto space-y-6">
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
                    onClick={() => handleTabChange('history')}
                    className="text-xs px-3.5 py-1.5 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium transition"
                  >
                    ← Back to Production Bills
                  </button>
                </div>
              </div>

              {adminBillFormError && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/50 rounded-xl text-xs text-red-600 dark:text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{adminBillFormError}</span>
                </div>
              )}

              {/* Step 1: Party Details & Transport Info */}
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
                      onClick={handleAddNewProductAdmin}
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
                    onClick={addManufacturedItemAdmin}
                    className="w-full sm:w-auto justify-center text-xs px-3.5 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium flex items-center gap-1.5 transition shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Item Built</span>
                  </button>
                </div>

                {manufacturedItems.map((item, itemIdx) => {
                  const lineProd = products.find((p) => p.id === item.productId);
                  const isDirectItem = item.productId === 'DIRECT';
                  const formula: FrameFormulaType = (lineProd ? lineProd.frame_formula_type : formulaType) as FrameFormulaType;
                  const pcs = Math.max(1, parseInt(item.pieceCount || '1', 10) || 1);
                  const itemLength = parseFloat(item.inputLength) || 0;
                  const itemBreadth = parseFloat(item.inputBreadth) || 0;
                  const itemPerimeterFeet = calculateRunningFeet(formula, itemLength, itemBreadth, 1);

                  // Calculate item-level aggregates
                  let itemTotalMetalKg = 0;
                  let itemEstCost = 0;
                  item.materials.forEach((mat) => {
                    const v = inventory.find((variant) => variant.id === mat.materialVariantId);
                    const calc = calculateMaterialDetailsAdmin(mat, item, v, formula);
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
                            onClick={() => removeManufacturedItemAdmin(itemIdx)}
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
                            onChange={(val) => updateManufacturedItemAdmin(itemIdx, 'productId', val)}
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
                            onChange={(e) => updateManufacturedItemAdmin(itemIdx, 'pieceCount', e.target.value)}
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
                                onChange={(e) => updateManufacturedItemAdmin(itemIdx, 'inputLength', e.target.value)}
                                placeholder="L (ft)"
                                className="w-full px-2.5 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                title="Length in feet"
                              />
                              <input
                                type="number"
                                step="0.01"
                                value={item.inputBreadth}
                                onChange={(e) => updateManufacturedItemAdmin(itemIdx, 'inputBreadth', e.target.value)}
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
                            onChange={(e) => updateManufacturedItemAdmin(itemIdx, 'itemPrice', e.target.value)}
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
                          const chosenV = inventory.find((v) => v.id === mat.materialVariantId);
                          const calc = calculateMaterialDetailsAdmin(mat, item, chosenV, formula);
                          const isDim = calc.isDimensional;

                          return (
                            <div
                              key={mat.id}
                              className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
                                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 font-mono">
                                  Material #{matIdx + 1}: {chosenV ? chosenV.material_name : 'Choose Component'}
                                </span>
                                {item.materials.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeMaterialFromItemAdmin(itemIdx, matIdx)}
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
                                    onChange={(val) => updateItemMaterialAdmin(itemIdx, matIdx, 'materialVariantId', val)}
                                    options={inventory.map((v) => {
                                      const vid = v.id || v.material_variant_id || '';
                                      const stockStr = v.base_unit === 'GRAM'
                                        ? `${(v.current_stock / 1000).toFixed(1)} kg`
                                        : `${v.current_stock} ${v.base_unit}`;
                                      return {
                                        value: vid,
                                        label: v.material_name,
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
                                        onChange={(e) => updateItemMaterialAdmin(itemIdx, matIdx, 'inputLengthFeet', e.target.value)}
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
                                        onChange={(e) => updateItemMaterialAdmin(itemIdx, matIdx, 'inputWeightKg', e.target.value)}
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
                                        onChange={(e) => updateItemMaterialAdmin(itemIdx, matIdx, 'quantityConsumed', e.target.value)}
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
                                          onChange={(e) => updateItemMaterialAdmin(itemIdx, matIdx, 'hsnCode', e.target.value)}
                                          placeholder="7308"
                                          className="w-full px-2 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 text-xs font-mono"
                                        />
                                        <select
                                          value={mat.uom}
                                          onChange={(e) => updateItemMaterialAdmin(itemIdx, matIdx, 'uom', e.target.value)}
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
                          onClick={() => addMaterialToItemAdmin(itemIdx)}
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

              {/* Step 3: Commercials */}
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
                  <DollarSign className="w-4 h-4 text-[#006EC4]" />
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

              {/* Action Buttons */}
              <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => handleTabChange('history')}
                  className="w-full sm:w-auto px-5 py-3 min-h-[46px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-[10px] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePreviewDraftInvoiceAdmin}
                  className="w-full sm:flex-1 py-3 min-h-[46px] bg-[#EEF5FC] dark:bg-slate-900 hover:bg-[#D6E8F8] border border-[#006EC4]/30 text-[#006EC4] dark:text-sky-300 text-sm font-semibold rounded-[10px] transition-colors flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Preview Draft Tax Invoice
                </button>
                <button
                  type="submit"
                  disabled={submittingAdminBill}
                  className="w-full sm:flex-1 py-3 min-h-[46px] bg-[#006EC4] hover:bg-[#005A9E] disabled:opacity-50 text-white text-sm font-semibold rounded-[10px] transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  {submittingAdminBill ? 'Generating Bill...' : 'Generate Bill'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        )}


        {/* TAB 4B: WORKER MANAGEMENT */}
        {activeTab === 'workers' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#006EC4]" />
                  Worker Account Management
                </h2>
                <p className="text-xs text-slate-400">
                  Create Worker accounts (Name &amp; Password), or block/unblock and delete workers directly from the dashboard.
                </p>
              </div>
              <span className="text-xs text-[#006EC4] dark:text-sky-300 bg-[#EEF5FC] dark:bg-sky-950/60 px-3.5 py-1.5 rounded-full border border-[#006EC4]/30 font-mono font-bold">
                {workers.length} Workers
              </span>
            </div>

            <form onSubmit={handleCreateWorker} className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 shadow-ims-card space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#006EC4]" />
                Create New Worker Account
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Worker Name <span className="text-red-500">*</span></label>
                  <input type="text" required value={newWorkerName} onChange={(e) => setNewWorkerName(e.target.value)} placeholder="e.g. worker3" className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password <span className="text-red-500">*</span></label>
                  <input type="password" required value={newWorkerPassword} onChange={(e) => setNewWorkerPassword(e.target.value)} placeholder="Min 4 characters" className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]" />
                </div>
                <button type="submit" disabled={creatingWorker} className="w-full py-2.5 px-4 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs shadow-sm transition">
                  {creatingWorker ? 'Creating...' : 'Create Worker Account'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#152036] shadow-ims-card ims-scrollbar">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F4F6F9] dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 font-semibold text-xs border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">Worker Name</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Bills</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {workers.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">@{w.username}</td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${w.is_active ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'}`}>
                          {w.is_active ? 'ACTIVE' : 'BLOCKED'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-700 dark:text-slate-300">{w.bills_count || 0}</td>
                      <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">{new Date(w.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button type="button" disabled={workerActionLoading === w.id} onClick={() => handleToggleBlockWorker(w)} className="px-3 py-1 rounded-full text-xs font-medium bg-[#EEF5FC] hover:bg-[#D6E8F8] text-[#006EC4] border border-[#006EC4]/30 transition">
                            {w.is_active ? 'Block' : 'Unblock'}
                          </button>
                          <button type="button" disabled={workerActionLoading === w.id} onClick={() => handleDeleteWorker(w)} className="px-3 py-1 rounded-full text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}


        {/* TAB 5: BOM & MASTERS */}
        {activeTab === 'masters' && (
          <div className="space-y-6">
            {/* Add New Product Master Form */}
            <form onSubmit={handleCreateMasterProduct} className="p-5 rounded-2xl bg-white dark:bg-[#152036] border border-slate-200/80 dark:border-slate-800 space-y-3.5 shadow-ims-card">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#006EC4]" />
                Add New Product / Item Built to Catalog
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Product / Item Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMasterProductName}
                    onChange={(e) => setNewMasterProductName(e.target.value)}
                    placeholder="e.g. Copper Door, Iron Window, Grill, etc."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Calculation Rule / Formula
                  </label>
                  <select
                    value={newMasterFormula}
                    onChange={(e) => setNewMasterFormula(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]"
                  >
                    <option value="DOOR_2L_PLUS_B">Door Rule: (2L + B)</option>
                    <option value="WINDOW_2_L_PLUS_B">Window Rule: 2(L + B)</option>
                    <option value="CUSTOM">Custom Calculation Formula</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creatingMasterProduct}
                  className="py-2.5 px-5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] disabled:opacity-50 text-white font-medium text-xs shadow-sm transition"
                >
                  {creatingMasterProduct ? 'Adding...' : 'Add to Catalog'}
                </button>
              </div>
            </form>

            {/* Active Products List (Shows all items appearing in Bill Generation dropdown) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Product Catalog &amp; Bill Generation Dropdown Items
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    These items appear in the &quot;Item Built&quot; dropdown when generating bills. You can add new items or remove items you no longer build.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25 font-mono">
                  {products.length} Products
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#152036] shadow-ims-card ims-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F6F9] dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 font-semibold text-xs border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">Product / Item Name</th>
                      <th className="px-4 py-3.5">Calculation Rule</th>
                      <th className="px-4 py-3.5">Formula Description</th>
                      <th className="px-4 py-3.5">Dropdown Status</th>
                      <th className="px-4 py-3.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400 font-sans">
                          No products in catalog. Add your first product above.
                        </td>
                      </tr>
                    ) : (
                      products.map((p, pIdx) => {
                        const formulaLabel =
                          p.frame_formula_type === 'DOOR_2L_PLUS_B'
                            ? '(2 × L) + B'
                            : p.frame_formula_type === 'WINDOW_2_L_PLUS_B'
                            ? '2 × (L + B)'
                            : 'Custom';

                        return (
                          <tr key={p.id || `prod-${pIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                            <td className="px-4 py-3 font-sans font-bold text-slate-900 dark:text-white">
                              {p.name}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/25">
                                {p.frame_formula_type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                              {formulaLabel}
                            </td>
                            <td className="px-4 py-3 font-sans">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                In Dropdown
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                disabled={deletingProductId === p.id}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition disabled:opacity-50"
                                title={`Remove "${p.name}" from catalog and dropdown`}
                              >
                                <Trash2 className="w-4 h-4 text-slate-400 hover:text-red-500" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Configured Material Variants */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Material Variants &amp; BOM Rules</h3>
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#152036] shadow-ims-card ims-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F6F9] dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 font-semibold text-xs border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Variant Name</th>
                      <th className="px-4 py-3.5">Base Unit</th>
                      <th className="px-4 py-3.5 text-right">BOM Weight / Foot (g/ft)</th>
                      <th className="px-4 py-3.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                    {inventory.map((v, vIdx) => {
                      const vid = v.id || v.material_variant_id || `variant-${vIdx}`;
                      const currentBom = parseFloat(v.bom_weight_per_foot_grams?.toString() || '0');
                      const editVal = bomEdits[vid] !== undefined ? bomEdits[vid] : String(currentBom);
                      const isModified = bomEdits[vid] !== undefined && parseFloat(bomEdits[vid]) !== currentBom;

                      return (
                        <tr key={`${vid}-${vIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                          <td className="px-4 py-3 font-sans font-bold text-[#006EC4] dark:text-sky-400">
                            {v.category}
                          </td>
                          <td className="px-4 py-3 font-sans font-medium text-slate-900 dark:text-white">
                            {v.material_name}
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                            {v.base_unit}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={editVal}
                                onChange={(e) =>
                                  setBomEdits((prev) => ({
                                    ...prev,
                                    [vid]: e.target.value,
                                  }))
                                }
                                className="w-28 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:border-[#006EC4] rounded-lg px-2.5 py-1.5 text-right text-xs font-bold text-[#006EC4] dark:text-sky-400 focus:outline-none"
                              />
                              <span className="text-[11px] text-slate-400">g/ft</span>
                              <button
                                type="button"
                                onClick={() => handleSaveBomWeight(vid, currentBom)}
                                disabled={savingBomId === vid}
                                className={`px-3 py-1.5 rounded-lg font-sans font-medium text-[11px] transition ${
                                  isModified
                                    ? 'bg-[#006EC4] hover:bg-[#005A9E] text-white shadow-sm'
                                    : 'bg-[#EEF5FC] dark:bg-slate-800 hover:bg-[#D6E8F8] text-[#006EC4] dark:text-slate-300 border border-[#006EC4]/25 dark:border-slate-700'
                                }`}
                              >
                                {savingBomId === vid ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterialVariant(v)}
                              disabled={deletingVariantId === vid}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition disabled:opacity-50"
                              title={`Remove "${v.material_name}" from inventory`}
                            >
                              <Trash2 className="w-4 h-4 text-slate-400 hover:text-red-500" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>


      {/* ==================================================================== */}
      {/* BILL APPROVAL & REVIEW MODAL — Figma Blurred Backdrop & White Modal  */}
      {/* ==================================================================== */}
      {showApprovalModal && selectedBill && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/30 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#152036] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-7 shadow-ims-modal space-y-4 sm:space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#006EC4]" />
                  Review Bill — #{selectedBill.bill_number}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Review production consumption and confirm approval or rejection.
                </p>
              </div>
              <button
                onClick={() => setShowApprovalModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Bill summary overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] dark:bg-slate-950/60 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Product</span>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedBill.product_name}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Customer</span>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedBill.customer_name}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Worker</span>
                <p className="font-semibold text-[#006EC4] dark:text-sky-400">@{selectedBill.worker_username}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase text-[10px]">Final Bill Total</span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                  ₹{parseFloat(selectedBill.final_total_inr?.toString() || '0').toFixed(2)}
                </p>
              </div>
            </div>

            {/* Consumed line items table */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Materials to Consume
              </span>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 ims-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F6F9] dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-[10px] uppercase border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Dimensions</th>
                      <th className="px-3 py-2 text-right">Feet</th>
                      <th className="px-3 py-2 text-right">Quantity</th>
                      <th className="px-3 py-2 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono text-[11px]">
                    {selectedBill.items?.map((item, itmIdx) => (
                      <tr key={item.id ? `${item.id}-${itmIdx}` : `modal-item-${itmIdx}`}>
                        <td className="px-3 py-2 font-sans font-medium text-slate-900 dark:text-slate-200">
                          {item.material_name}
                        </td>
                        <td className="px-3 py-2 text-slate-500">
                          {item.input_length && item.input_breadth ? `${item.input_length}' × ${item.input_breadth}'` : '-'}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                          {item.calculated_feet ? `${item.calculated_feet} ft` : '-'}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-[#006EC4] dark:text-sky-400">
                          {item.unit === 'GRAM' ? `${(item.actual_quantity_consumed / 1000).toFixed(2)} kg` : `${item.actual_quantity_consumed} ${item.unit}`}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                          ₹{parseFloat(item.line_cost_inr?.toString() || '0').toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>


            {/* Command Input Area */}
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

              {/* Dynamic Action Visuals */}
              {isApprove && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold">Bill Approval:</strong>
                    Consumes material stock from ERP inventory ledger and marks bill as Approved.
                  </div>
                </div>
              )}

              {isSecret && (
                <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-700 dark:text-purple-300 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-purple-600 dark:text-purple-400" />
                  <div>
                    <strong className="block font-semibold">🔒 Secret Authorization Key Recognized ({commandInput.trim()}):</strong>
                    This bill will be processed in stealth mode. Consumed raw materials will be deducted from inventory ledger as production scrap, order details will be synced to Google Sheets, and the bill record will be purged from the database.
                  </div>
                </div>
              )}

              {isReject && (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2">
                    <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-semibold">Bill Rejection:</strong>
                      No inventory deducted. Rejection reason will remain visible on worker portal for strictly 24 hours.
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Reason for Rejection <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Incorrect dimensions, out of stock, revised pricing needed"
                      className="w-full bg-white dark:bg-slate-950 border border-red-300 dark:border-rose-500/50 rounded-[10px] px-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Quick Mode Select Buttons */}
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
                className="px-3.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-medium transition"
              >
                Reject Bill
              </button>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowApprovalModal(false)}
                disabled={processingDecision}
                className="px-5 py-2.5 rounded-[10px] bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleExecuteDecision}
                disabled={!isValidCommand || processingDecision || (isReject && !rejectionReason.trim())}
                className={`px-6 py-2.5 rounded-[10px] font-medium text-xs transition shadow-sm flex items-center gap-1.5 ${
                  !isValidCommand
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    : isReject
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : isSecret
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'bg-[#006EC4] hover:bg-[#005A9E] text-white'
                }`}
              >
                {processingDecision ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Processing...
                  </>
                ) : isReject ? (
                  'Confirm Rejection'
                ) : isSecret ? (
                  'Confirm Secret Approval'
                ) : (
                  'Confirm Approval'
                )}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* ==================================================================== */}
      {/* ADD STOCK MODAL (with Purchase Scrap split)                           */}
      {/* ==================================================================== */}
      {showAddStockModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/30 backdrop-blur-md">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-[#152036] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-7 shadow-ims-modal space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Box className="w-5 h-5 text-[#006EC4]" />
                  Add Inventory &amp; Total Investment
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Add new product stock and investment to ERP inventory.
                </p>
              </div>
              <button
                onClick={() => setShowAddStockModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStock} className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">1. Product Name <span className="text-red-500">*</span></label>
                <button
                  type="button"
                  onClick={() => setStockUseNewProduct(!stockUseNewProduct)}
                  className="text-[11px] font-semibold text-[#006EC4] hover:underline"
                >
                  {stockUseNewProduct ? 'Select Existing Product' : 'Enter New Product Name'}
                </button>
              </div>

              {stockUseNewProduct ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <input type="text" required value={stockProductName} onChange={(e) => setStockProductName(e.target.value)} placeholder="e.g. Galvanized Steel Sheet / MS Pipe" className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]" />
                  </div>
                  <select value={stockCategory} onChange={(e) => setStockCategory(e.target.value)} className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3 py-2.5 text-xs text-slate-900 dark:text-white">
                    <option value="COIL">COIL</option>
                    <option value="PIPE">PIPE</option>
                    <option value="HINGES">HINGES</option>
                    <option value="PAINT">PAINT</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
              ) : (
                <SearchableSelect
                  value={stockVariantId}
                  onChange={(val) => setStockVariantId(val)}
                  options={inventory.map((v) => {
                    const vid = v.id || v.material_variant_id || '';
                    return {
                      value: vid,
                      label: v.material_name,
                      badge: v.category,
                      sublabel: `${v.display_unit || v.base_unit}`,
                      category: v.category,
                    };
                  })}
                  placeholder="Select material to add stock..."
                  searchPlaceholder="Search material name or category..."
                />
              )}


              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">2. Measurement Unit <span className="text-red-500">*</span></label>
                  <select value={stockMeasurementUnit} onChange={(e) => setStockMeasurementUnit(e.target.value)} className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3 py-2.5 text-xs text-slate-900 dark:text-white font-mono">
                    <option value="kg">kg (Kilograms)</option>
                    <option value="ft">ft (Running Feet)</option>
                    <option value="pcs">pcs (Pieces)</option>
                    <option value="gram">gram (Grams)</option>
                    <option value="litre">litre (Litres)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">3. Quantity <span className="text-red-500">*</span></label>
                  <input type="number" step="any" required value={stockPurchasedQty} onChange={(e) => setStockPurchasedQty(e.target.value)} placeholder={`e.g. 50 (${stockMeasurementUnit})`} className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#006EC4] dark:text-sky-400 mb-1">4. Total Investment (₹) <span className="text-red-500">*</span></label>
                  <input type="number" step="any" required value={stockTotalInvestment} onChange={(e) => setStockTotalInvestment(e.target.value)} placeholder="e.g. 15000" className="w-full bg-white dark:bg-slate-950 border border-[#006EC4] rounded-[10px] px-3.5 py-2.5 text-xs text-[#006EC4] dark:text-sky-300 font-bold font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Supplier</label>
                  <input type="text" value={stockSupplier} onChange={(e) => setStockSupplier(e.target.value)} placeholder="Vendor name" className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Invoice #</label>
                  <input type="text" value={stockInvoice} onChange={(e) => setStockInvoice(e.target.value)} placeholder="Inv-1029" className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <input
                  type="text"
                  value={stockNotes}
                  onChange={(e) => setStockNotes(e.target.value)}
                  placeholder="Optional delivery details..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStockModal(false)}
                  className="px-5 py-2.5 rounded-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStock}
                  className="px-6 py-2.5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs transition shadow-sm flex items-center gap-1.5"
                >
                  {savingStock ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Record Receipt'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ==================================================================== */}
      {/* SCRAP SALE MODAL — Figma Blurred Backdrop & White Modal              */}
      {/* ==================================================================== */}
      {showScrapSaleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-md">
          <div className="w-full max-w-md bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-ims-modal space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-500" />
                  Record Floor Scrap Cash Sale
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Logs cash revenue from workshop scrap disposal.
                </p>
              </div>
              <button
                onClick={() => setShowScrapSaleModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordScrapSale} className="space-y-4">
              {scrapSaleEntryId ? (
                <div className="p-3.5 rounded-2xl bg-[#FFF4E5]/60 dark:bg-slate-950 border border-amber-300/60 dark:border-amber-500/30 text-xs">
                  <span className="text-slate-500 block text-[10px] uppercase">Selling Scrap Batch</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">{scrapSaleItemLabel}</span>
                  <span className="block text-amber-600 dark:text-amber-400 font-mono mt-0.5 font-semibold">
                    Available in this batch: {scrapSaleMaxQty.toFixed(2)} {scrapSaleUnit}
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Select Unsold Scrap Material</label>
                  <select
                    value={scrapSaleVariantId}
                    onChange={(e) => {
                      const vid = e.target.value;
                      setScrapSaleVariantId(vid);
                      const found = scrapSummary.find((s) => s.material_variant_id === vid);
                      if (found) {
                        setScrapSaleUnit(found.unit || 'KG');
                        setScrapSaleMaxQty(found.unsold_scrap);
                        setScrapSaleQtyKg(String(found.unsold_scrap));
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]"
                  >
                    {scrapSummary
                      .filter((s) => s.unsold_scrap > 0)
                      .map((s, sIdx) => (
                        <option key={`select-scrap-${s.material_variant_id}-${sIdx}`} value={s.material_variant_id}>
                          {s.material_name} ({s.category}) — Available: {s.unsold_scrap.toFixed(2)} {s.unit}
                        </option>
                      ))}
                  </select>
                </div>
              )}


              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Quantity Sold ({scrapSaleUnit}) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    max={scrapSaleMaxQty > 0 ? scrapSaleMaxQty : undefined}
                    required
                    value={scrapSaleQtyKg}
                    onChange={(e) => setScrapSaleQtyKg(e.target.value)}
                    placeholder="e.g. 25.5"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Sold Amount (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={scrapSaleAmountInr}
                    onChange={(e) => setScrapSaleAmountInr(e.target.value)}
                    placeholder="e.g. 5100"
                    className="w-full bg-white dark:bg-slate-950 border border-[#006EC4] rounded-[10px] px-3.5 py-2.5 text-xs text-[#006EC4] dark:text-emerald-300 font-bold focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes / Buyer (Optional)</label>
                <input
                  type="text"
                  value={scrapSaleNotes}
                  onChange={(e) => setScrapSaleNotes(e.target.value)}
                  placeholder="e.g. Sold to scrap dealer"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-[10px] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#006EC4]"
                />
              </div>

              <p className="text-[11px] text-slate-500 bg-[#F8FAFC] dark:bg-slate-950/70 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                Note: This scrap sale and ₹ amount will be recorded in the ERP scrap ledger.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowScrapSaleModal(false)}
                  className="px-5 py-2.5 rounded-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingScrapSale}
                  className="px-6 py-2.5 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white font-medium text-xs transition shadow-sm flex items-center gap-1.5"
                >
                  {savingScrapSale ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Logging...
                    </>
                  ) : (
                    'Record Cash Sale'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ==================================================================== */}
      {/* BILL INSPECT DRAWER / MODAL — Figma Blurred Backdrop & White Modal   */}
      {/* ==================================================================== */}
      {showInspectModal && inspectBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-md">
          <div className="w-full max-w-2xl bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-ims-modal space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#006EC4]" />
                  Bill #{inspectBill.bill_number} Details
                </h3>
                <p className="text-xs text-slate-400">
                  {inspectBill.product_name} • Customer: {inspectBill.customer_name}
                </p>
              </div>
              <button
                onClick={() => setShowInspectModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Selling Price</span>
                <p className="font-bold text-slate-900 dark:text-white font-mono">
                  ₹{parseFloat(inspectBill.selling_price_inr?.toString() || '0').toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">GST ({inspectBill.gst_rate || 18}%)</span>
                <p className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                  ₹{parseFloat(inspectBill.gst_amount_inr?.toString() || '0').toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Final Total</span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  ₹{parseFloat(inspectBill.final_total_inr?.toString() || '0').toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Status</span>
                <p className="font-bold text-[#006EC4] dark:text-white uppercase">{inspectBill.status}</p>
                {inspectBill.decided_by_username && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                    by @{inspectBill.decided_by_username}
                  </p>
                )}
              </div>
            </div>

            {(() => {
              const fin = getBillFinancials(inspectBill);
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#EEF5FC]/60 dark:bg-slate-950 p-3.5 rounded-2xl border border-[#006EC4]/25 text-xs font-mono">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-sans">Cash Collected</span>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{fin.cashAmount.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-sans">Online / UPI</span>
                    <p className="font-bold text-sky-600 dark:text-sky-400">
                      ₹{fin.onlineAmount.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-sans">Total Paid</span>
                    <p className="font-bold text-slate-900 dark:text-white">
                      ₹{fin.totalPaid.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-sans">Balance Due</span>
                    <p className={`font-bold ${fin.balanceDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {fin.balanceDue > 0 ? `₹${fin.balanceDue.toFixed(2)}` : 'Fully Paid ✓'}
                    </p>
                  </div>
                </div>
              );
            })()}

            {inspectBill.rejection_reason && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs text-rose-600 dark:text-rose-400">
                <strong>Rejection Reason:</strong> {inspectBill.rejection_reason}
              </div>
            )}


            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Line Items</span>
              <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 ims-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4F6F9] dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-[10px] uppercase border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Dimensions</th>
                      <th className="px-3 py-2 text-right">Running Feet</th>
                      <th className="px-3 py-2 text-right">Quantity</th>
                      <th className="px-3 py-2 text-right">Line Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-mono text-[11px]">
                    {inspectBill.items?.map((item, insIdx) => (
                      <tr key={item.id ? `${item.id}-${insIdx}` : `inspect-item-${insIdx}`}>
                        <td className="px-3 py-2 font-sans font-medium text-slate-900 dark:text-slate-200">
                          {item.material_name}
                        </td>
                        <td className="px-3 py-2 text-slate-500">
                          {item.input_length && item.input_breadth ? `${item.input_length}' × ${item.input_breadth}'` : '-'}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                          {item.calculated_feet ? `${item.calculated_feet} ft` : '-'}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-[#006EC4] dark:text-sky-400">
                          {item.unit === 'GRAM' ? `${(item.actual_quantity_consumed / 1000).toFixed(2)} kg` : `${item.actual_quantity_consumed} ${item.unit}`}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                          ₹{parseFloat(item.line_cost_inr?.toString() || '0').toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openAndPrintTaxInvoice(inspectBill, 'Original Copy')}
                  className="px-4 py-2 rounded-[10px] bg-[#006EC4] hover:bg-[#005A9E] text-white text-xs font-medium flex items-center gap-1.5 shadow-sm transition"
                >
                  <Printer className="w-4 h-4" />
                  Download / Print (Original Copy)
                </button>
                <button
                  onClick={() => openAndPrintTaxInvoice(inspectBill, 'Duplicate Copy')}
                  className="px-4 py-2 rounded-[10px] bg-[#EEF5FC] dark:bg-slate-800 hover:bg-[#D6E8F8] text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/30 text-xs font-medium flex items-center gap-1.5 transition"
                >
                  <Printer className="w-4 h-4" />
                  Download / Print (Duplicate Copy)
                </button>
              </div>
              <button
                onClick={() => setShowInspectModal(false)}
                className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-300 text-xs font-medium transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Mobile Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111C33]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-safe">
        <div className="grid grid-cols-6 gap-0.5 p-1">
          <button
            type="button"
            onClick={() => handleTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-semibold transition ${
              activeTab === 'dashboard' ? 'bg-[#006EC4] text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('generate')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold transition ${
              activeTab === 'generate'
                ? 'bg-[#006EC4] text-white shadow-sm'
                : 'text-[#006EC4] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40'
            }`}
          >
            <Plus className="w-4 h-4 mb-0.5 stroke-[2.5]" />
            <span>Bill</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('queue')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-semibold transition relative ${
              activeTab === 'queue' ? 'bg-[#006EC4] text-white' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Clock className="w-4 h-4 mb-0.5" />
            <span>Queue</span>
            {pendingBills.length > 0 && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('inventory')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-semibold transition ${
              activeTab === 'inventory' ? 'bg-[#006EC4] text-white' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Box className="w-4 h-4 mb-0.5" />
            <span>Stock</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('history')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-semibold transition ${
              activeTab === 'history' ? 'bg-[#006EC4] text-white' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FileText className="w-4 h-4 mb-0.5" />
            <span>Bills</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('masters')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-semibold transition ${
              activeTab === 'masters' ? 'bg-[#006EC4] text-white' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Layers className="w-4 h-4 mb-0.5" />
            <span>BOM</span>
          </button>
        </div>
      </nav>
      </div>
    </div>
  );
}

