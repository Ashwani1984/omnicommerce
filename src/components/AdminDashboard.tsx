import React, { useState, useEffect, useMemo } from 'react';
import { io } from 'socket.io-client';
import { 
  Box, Tag, ClipboardList, Plus, Edit2, Trash2, 
  ChevronRight, Search, Filter, AlertCircle, CheckCircle, 
  ArrowUpRight, Package, User as UserIcon, Clock, DollarSign, X, XCircle,
  Upload, Image as ImageIcon, GripVertical,
  Type, Hash, ToggleLeft, List, ChevronDown, Layers,
  Star, MessageCircle, ShieldCheck, Settings, ArrowRight, Shield, Users, Mail, Smartphone,
  LayoutDashboard, Activity, Zap, ExternalLink, Sparkles, MessageSquare,
  Terminal, Truck
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { Product, Order, UserRole, Category, OrderStatus, User } from '../domain/entities';

const STATUS_META: Record<string, { color: string, icon: any, label: string }> = {
  [OrderStatus.Pending]: { color: 'amber', icon: Clock, label: 'Pending' },
  [OrderStatus.Processing]: { color: 'indigo', icon: Zap, label: 'Processing' },
  [OrderStatus.Shipped]: { color: 'blue', icon: Truck, label: 'Shipped' },
  [OrderStatus.Delivered]: { color: 'emerald', icon: CheckCircle, label: 'Delivered' },
  [OrderStatus.Cancelled]: { color: 'rose', icon: XCircle, label: 'Cancelled' },
};

interface MultiImageUploadProps {
  images: string[];
  onChange: (images: string[]) => void;
  error?: string;
}

function MultiImageUpload({ images, onChange, error }: MultiImageUploadProps) {
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const readers = Array.from(files).map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file as File);
      });
    });

    Promise.all(readers).then(newImages => {
      onChange([...images, ...newImages]);
    });
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onChange(newImages);
  };

  const handleDragStart = (index: number) => {
    setDraggedIdx(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (index: number) => {
    if (draggedIdx === null) return;
    if (draggedIdx === index) {
      setDraggedIdx(null);
      return;
    }
    const newImages = [...images];
    const draggedItem = newImages[draggedIdx];
    newImages.splice(draggedIdx, 1);
    newImages.splice(index, 0, draggedItem);
    onChange(newImages);
    setDraggedIdx(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Spectral Assets (Images)</label>
        <span className="text-[9px] font-mono text-slate-300">{images.length} Units Mounted</span>
      </div>
      
      <div className={`grid grid-cols-4 gap-2 p-4 bg-slate-50 border-2 border-dashed rounded-sm transition-colors ${error ? 'border-rose-200 bg-rose-50/30' : 'border-slate-100'}`}>
        <AnimatePresence mode="popLayout">
          {images.map((url, idx) => (
            <motion.div 
              layout
              key={url + idx}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ 
                scale: 1, 
                opacity: 1,
                zIndex: draggedIdx === idx ? 10 : 1
              }}
              exit={{ scale: 0.8, opacity: 0 }}
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(idx)}
              className={`relative aspect-square bg-white border rounded-sm overflow-hidden group cursor-move transition-shadow ${draggedIdx === idx ? 'shadow-xl border-indigo-500 scale-105' : 'border-slate-200 shadow-sm'}`}
            >
              <img src={url} className="w-full h-full object-cover" alt={`Asset ${idx}`} />
              
              <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 p-0.5 rounded-sm shadow-sm pointer-events-none">
                <GripVertical size={10} className="text-slate-400" />
              </div>

              <button 
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute inset-0 bg-rose-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        
        <label className="aspect-square bg-white border border-slate-200 rounded-sm flex flex-col items-center justify-center text-slate-300 hover:text-indigo-600 hover:border-indigo-200 cursor-pointer transition-all shadow-sm">
          <Upload size={16} className="mb-1" />
          <span className="text-[8px] font-bold uppercase tracking-tighter">Upload</span>
          <input 
            type="file" 
            className="hidden" 
            multiple 
            accept="image/*" 
            onChange={handleFileChange} 
          />
        </label>
      </div>
      <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tighter italic">Drag and drop images to adjust sequence.</p>
      {error && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{error}</p>}
    </div>
  );
}

interface RecursiveAttributeEditorProps {
  attributes: Record<string, any>;
  onChange: (attributes: Record<string, any>) => void;
  level?: number;
}

function RecursiveAttributeEditor({ attributes, onChange, level = 0 }: RecursiveAttributeEditorProps) {
  const [editorMode, setEditorMode] = useState<'form' | 'json'>('form');
  const [jsonText, setJsonText] = useState(JSON.stringify(attributes, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  const handleKeyChange = (oldKey: string, newKey: string) => {
    if (newKey === oldKey || !newKey.trim()) return;
    const newAttrs = { ...attributes };
    newAttrs[newKey] = newAttrs[oldKey];
    delete newAttrs[oldKey];
    onChange(newAttrs);
  };

  const handleValueChange = (key: string, newValue: any) => {
    const newAttrs = { ...attributes };
    newAttrs[key] = newValue;
    onChange(newAttrs);
  };

  const removeAttribute = (key: string) => {
    const newAttrs = { ...attributes };
    delete newAttrs[key];
    onChange(newAttrs);
  };

  const changeType = (key: string, type: 'string' | 'number' | 'boolean' | 'object' | 'select' | 'color') => {
    let newValue: any;
    const currentValue = attributes[key];

    switch (type) {
      case 'string':
        newValue = String(currentValue === null || typeof currentValue === 'object' ? '' : currentValue);
        break;
      case 'number':
        newValue = Number(currentValue) || 0;
        break;
      case 'boolean':
        newValue = Boolean(currentValue);
        break;
      case 'object':
        newValue = {};
        break;
      case 'select':
        newValue = { value: String(currentValue), options: [String(currentValue)], __isSelect: true };
        break;
      case 'color':
        newValue = '#4f46e5';
        break;
    }
    handleValueChange(key, newValue);
  };

  const addField = (presetKey?: string) => {
    let i = 1;
    let newKey = presetKey || `attr_${i}`;
    while (attributes[newKey] !== undefined) {
      i++;
      newKey = presetKey ? `${presetKey}_${i}` : `attr_${i}`;
    }
    onChange({ ...attributes, [newKey]: "" });
  };

  const addNested = () => {
    let i = 1;
    let newKey = `group_${i}`;
    while (attributes[newKey] !== undefined) {
      i++;
      newKey = `group_${i}`;
    }
    onChange({ ...attributes, [newKey]: {} });
  };

  const handleJsonUpdate = (text: string) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('Must be a valid object');
      }
      setJsonError(null);
      onChange(parsed);
    } catch (e) {
      setJsonError((e as Error).message);
    }
  };

  useEffect(() => {
    if (editorMode === 'json') {
      setJsonText(JSON.stringify(attributes, null, 2));
    }
  }, [editorMode]);

  return (
    <div className={`space-y-3 ${level > 0 ? 'ml-6 border-l border-slate-100 pl-4 py-1' : ''}`}>
      {level === 0 && (
        <div className="flex items-center justify-between gap-4 mb-4 bg-slate-50 p-1 rounded-sm border border-slate-200">
           <div className="flex gap-1">
            <button 
                type="button"
                onClick={() => setEditorMode('form')}
                className={`px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${editorMode === 'form' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Dynamic Form
            </button>
            <button 
                type="button"
                onClick={() => setEditorMode('json')}
                className={`px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${editorMode === 'json' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Raw JSON
            </button>
           </div>
           {editorMode === 'form' && (
             <div className="flex items-center gap-2 overflow-x-auto scroller-hidden">
               <span className="text-[8px] font-black text-slate-300 uppercase tracking-tighter shrink-0">Common:</span>
               {['color', 'size', 'material', 'brand', 'weight'].map(k => (
                 <button 
                  key={k}
                  type="button"
                  onClick={() => addField(k)}
                  className="text-[8px] font-bold text-slate-500 hover:text-indigo-600 uppercase tracking-tighter"
                 >
                   +{k}
                 </button>
               ))}
             </div>
           )}
        </div>
      )}

      {editorMode === 'json' && level === 0 ? (
        <div className="space-y-2">
          <textarea 
            value={jsonText}
            onChange={(e) => handleJsonUpdate(e.target.value)}
            className={`w-full h-[300px] p-4 bg-slate-900 text-indigo-300 font-mono text-[10px] rounded-sm border-2 focus:outline-none transition-colors ${jsonError ? 'border-rose-500' : 'border-slate-800 focus:border-indigo-600'}`}
          />
          {jsonError && <p className="text-[9px] text-rose-500 font-bold uppercase tracking-widest italic">{jsonError}</p>}
        </div>
      ) : (
        <>
          {Object.entries(attributes).map(([key, value], idx) => {
            const isObject = value !== null && typeof value === 'object' && !Array.isArray(value) && !value.__isSelect;
            const isSelect = value !== null && typeof value === 'object' && value.__isSelect;
            
            let currentType: 'string' | 'number' | 'boolean' | 'object' | 'select' | 'color' = 'string';
            if (isObject) currentType = 'object';
            else if (isSelect) currentType = 'select';
            else if (typeof value === 'number') currentType = 'number';
            else if (typeof value === 'boolean') currentType = 'boolean';
            else if (typeof value === 'string' && value.startsWith('#') && value.length === 7) currentType = 'color';

            return (
              <div key={key + idx} className={`group relative space-y-2 p-2 rounded-sm transition-colors ${isObject ? 'bg-slate-50/50 border border-slate-100' : 'hover:bg-slate-50'}`}>
                <div className="flex gap-2 items-center">
                  <div className="flex items-center gap-1.5 w-[140px] shrink-0">
                    <div className="dropdown relative group/type">
                      <button type="button" className="p-1 px-1.5 bg-white border border-slate-200 rounded-sm text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all flex items-center gap-1">
                        {currentType === 'string' && <Type size={10} />}
                        {currentType === 'number' && <Hash size={10} />}
                        {currentType === 'boolean' && <ToggleLeft size={10} />}
                        {currentType === 'select' && <List size={10} />}
                        {currentType === 'object' && <Layers size={10} />}
                        {currentType === 'color' && <div className="w-2.5 h-2.5 rounded-full border border-slate-200" style={{ backgroundColor: value }} />}
                        <ChevronDown size={8} />
                      </button>
                      <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 shadow-xl rounded-sm py-1 z-20 hidden group-hover/type:block min-w-[100px]">
                        {[
                          { id: 'string', icon: <Type size={10} />, label: 'String' },
                          { id: 'number', icon: <Hash size={10} />, label: 'Number' },
                          { id: 'boolean', icon: <ToggleLeft size={10} />, label: 'Boolean' },
                          { id: 'select', icon: <List size={10} />, label: 'Select' },
                          { id: 'color', icon: <Activity size={10} />, label: 'Color' },
                          { id: 'object', icon: <Layers size={10} />, label: 'Object' },
                        ].map(t => (
                          <button 
                            key={t.id}
                            type="button"
                            onClick={() => changeType(key, t.id as any)}
                            className={`w-full text-left px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-slate-50 ${currentType === t.id ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-600'}`}
                          >
                            {t.icon} {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input 
                      type="text"
                      placeholder="ID"
                      value={key}
                      onChange={(e) => handleKeyChange(key, e.target.value)}
                      className="w-full h-7 px-2 bg-transparent text-[10px] focus:outline-none font-mono font-bold text-slate-700"
                    />
                  </div>

                  {!isObject && (
                    <div className="flex-1 flex gap-2 items-center">
                      {currentType === 'string' && (
                        <input 
                          type="text"
                          placeholder="Value"
                          value={value as string}
                          onChange={(e) => handleValueChange(key, e.target.value)}
                          className="w-full h-7 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono shadow-sm"
                        />
                      )}
                      {currentType === 'number' && (
                        <input 
                          type="number"
                          placeholder="Value"
                          value={value as number}
                          onChange={(e) => handleValueChange(key, parseFloat(e.target.value) || 0)}
                          className="w-full h-7 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono shadow-sm"
                        />
                      )}
                      {currentType === 'boolean' && (
                        <button 
                          type="button"
                          onClick={() => handleValueChange(key, !value)}
                          className={`h-7 px-3 rounded-sm text-[9px] font-bold uppercase tracking-widest border transition-all ${value ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-rose-50 border-rose-200 text-rose-600'}`}
                        >
                          {String(value)}
                        </button>
                      )}
                      {currentType === 'color' && (
                        <div className="flex items-center gap-2 flex-1">
                          <input 
                            type="color"
                            value={value as string}
                            onChange={(e) => handleValueChange(key, e.target.value)}
                            className="w-8 h-7 bg-white border border-slate-200 rounded-sm cursor-pointer p-0.5"
                          />
                          <input 
                            type="text"
                            value={value as string}
                            onChange={(e) => handleValueChange(key, e.target.value)}
                            className="flex-1 h-7 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none font-mono uppercase tracking-widest"
                          />
                        </div>
                      )}
                      {currentType === 'select' && (
                        <div className="flex-1 flex gap-2">
                          <select 
                            value={(value as any).value}
                            onChange={(e) => handleValueChange(key, { ...value, value: e.target.value })}
                            className="flex-1 h-7 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono shadow-sm"
                          >
                            {(value as any).options.map((opt: string) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                          <input 
                            type="text"
                            placeholder="Options (csv)"
                            value={(value as any).options.join(', ')}
                            onChange={(e) => {
                              const opts = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                              handleValueChange(key, { ...value, options: opts });
                            }}
                            className="w-[100px] h-7 px-2 bg-white border border-slate-100 rounded-sm text-[8px] focus:outline-none italic text-slate-400 font-mono"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {isObject && (
                    <div className="flex-1 text-[9px] font-bold text-slate-300 uppercase tracking-widest italic select-none">
                      Group Context
                    </div>
                  )}

                  <button 
                    type="button"
                    onClick={() => removeAttribute(key)}
                    className="p-1.5 text-slate-300 hover:text-rose-600 transition-colors"
                    title="Remove Attribute"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                
                {isObject && (
                  <div className="pl-2">
                    <RecursiveAttributeEditor 
                      attributes={value as Record<string, any>} 
                      onChange={(newVal) => handleValueChange(key, newVal)}
                      level={level + 1}
                    />
                  </div>
                )}
              </div>
            );
          })}
          
          <div className="flex gap-2 pt-1">
            <button 
              type="button"
              onClick={() => addField()}
              className="text-[8px] font-bold text-indigo-600 uppercase tracking-widest hover:text-slate-900 flex items-center gap-1 bg-indigo-50/50 hover:bg-indigo-100 px-2 py-1 rounded-sm border border-indigo-100/50 transition-all"
            >
              <Plus size={10} /> Add Attribute
            </button>
            <button 
              type="button"
              onClick={addNested}
              className="text-[8px] font-bold text-slate-600 uppercase tracking-widest hover:text-slate-900 flex items-center gap-1 bg-slate-100/50 hover:bg-slate-200 px-2 py-1 rounded-sm border border-slate-200/50 transition-all"
            >
              <Plus size={10} /> Create Group
            </button>
          </div>
          {Object.keys(attributes).length === 0 && level === 0 && (
              <div className="py-8 flex flex-col items-center justify-center border border-dashed border-slate-100 rounded-sm bg-slate-50/30">
                <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">Metadata Repository Empty</p>
                <p className="text-[8px] text-slate-300 italic mt-1 uppercase">Initialize properties above</p>
              </div>
          )}
        </>
      )}
    </div>
  );
}

interface VariationManagerProps {
  variations: any[];
  onChange: (variations: any[]) => void;
}

function VariationManager({ variations, onChange }: VariationManagerProps) {
  const addVariation = () => {
    onChange([
      ...variations,
      {
        sku: '',
        name: '',
        price: 0,
        stockLevel: 0,
        attributes: {}
      }
    ]);
  };

  const updateVariation = (index: number, updates: any) => {
    const newVariations = [...variations];
    newVariations[index] = { ...newVariations[index], ...updates };
    onChange(newVariations);
  };

  const removeVariation = (index: number) => {
    const newVariations = [...variations];
    newVariations.splice(index, 1);
    onChange(newVariations);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-slate-50 p-2 border-l-2 border-indigo-500">
        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Product Variations (Sizes, Colors, etc.)</label>
        <button 
          type="button" 
          onClick={addVariation}
          className="text-[8px] font-bold text-indigo-600 uppercase tracking-widest hover:text-slate-900 flex items-center gap-1 bg-white px-2 py-1 rounded-sm border border-indigo-100 shadow-sm transition-all"
        >
          <Plus size={10} /> Add Variation
        </button>
      </div>

      <div className="space-y-3">
        {variations.map((v, idx) => (
          <div key={idx} className="p-4 bg-slate-50/50 border border-slate-200 rounded-sm space-y-3 relative group">
            <button 
              type="button" 
              onClick={() => removeVariation(idx)}
              className="absolute top-2 right-2 text-slate-300 hover:text-rose-600 p-1 transition-colors"
            >
              <Trash2 size={12} />
            </button>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[8px] font-bold uppercase text-slate-400 tracking-tighter">Variation SKU</label>
                <input 
                  type="text" 
                  value={v.sku}
                  onChange={e => updateVariation(idx, { sku: e.target.value })}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] font-mono focus:outline-none"
                  placeholder="SKU-RED-XL"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold uppercase text-slate-400 tracking-tighter">Display Name</label>
                <input 
                  type="text" 
                  value={v.name}
                  onChange={e => updateVariation(idx, { name: e.target.value })}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none"
                  placeholder="Red / XL"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[8px] font-bold uppercase text-slate-400 tracking-tighter">Price</label>
                <input 
                  type="number" 
                  value={v.price}
                  onChange={e => updateVariation(idx, { price: parseFloat(e.target.value) || 0 })}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] font-mono focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold uppercase text-slate-400 tracking-tighter">Stock</label>
                <input 
                  type="number" 
                  value={v.stockLevel}
                  onChange={e => updateVariation(idx, { stockLevel: parseInt(e.target.value) || 0 })}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[8px] font-bold uppercase text-slate-400 tracking-tighter">Variation Attributes</label>
              <div className="bg-white border border-slate-100 rounded-sm p-2">
                <RecursiveAttributeEditor 
                  attributes={v.attributes}
                  onChange={(attrs) => updateVariation(idx, { attributes: attrs })}
                  level={1}
                />
              </div>
            </div>
          </div>
        ))}

        {variations.length === 0 && (
          <div className="py-6 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-sm bg-slate-50/30">
            <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest text-center">No Variations Configured</p>
            <p className="text-[8px] text-slate-300 italic mt-1 uppercase text-center max-w-[200px]">Use variations for products with multiple sizes, colors, or specifications.</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface AdminDashboardProps {
  currentUser: { id: string; name: string; role: UserRole };
  token: string;
}

export function AdminDashboard({ currentUser, token }: AdminDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'products' | 'orders' | 'categories' | 'reviews' | 'settings' | 'users' | 'analytics' | 'promotions'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [aiInsights, setAiInsights] = useState<any[]>([]);
  const [rejectingReview, setRejectingReview] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewSentiment, setReviewSentiment] = useState<{score: number, positiveThemes: string[], negativeThemes: string[]} | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSentimentLoading, setIsSentimentLoading] = useState(false);
  const [settings, setSettings] = useState({
    siteName: 'Nexus E-Commerce',
    currency: 'INR',
    taxRate: 18,
    shippingFee: 150,
    supportEmail: 'support@nexus.com',
    orderPrefix: 'NEX',
    demoMode: true,
    maintenanceMode: false
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [minStock, setMinStock] = useState<number | ''>('');
  const [categoryIdFilter, setCategoryIdFilter] = useState('');
  const [attributeSearch, setAttributeSearch] = useState('');
  const [reviewSortOption, setReviewSortOption] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [isBulkCategoryModalOpen, setIsBulkCategoryModalOpen] = useState(false);
  const [isBulkPriceModalOpen, setIsBulkPriceModalOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkPriceValue, setBulkPriceValue] = useState<number | ''>('');
  const [bulkPriceMode, setBulkPriceMode] = useState<'fixed' | 'percent'>('fixed');
  const [isBulkDiscountModalOpen, setIsBulkDiscountModalOpen] = useState(false);
  const [bulkDiscountValue, setBulkDiscountValue] = useState<number | ''>('');
  const [bulkDiscountType, setBulkDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const [bulkUploadData, setBulkUploadData] = useState('');
  const [isBulkUploading, setIsBulkUploading] = useState(false);

  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUserDetail, setEditingUserDetail] = useState<User | null>(null);

  useEffect(() => {
    if (isUserModalOpen && viewingUser) {
      setEditingUserDetail({ ...viewingUser });
    } else {
      setEditingUserDetail(null);
    }
  }, [isUserModalOpen, viewingUser]);

  const [coupons, setCoupons] = useState<any[]>([]);
  const [isAddingCoupon, setIsAddingCoupon] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: 0,
    minOrderAmount: 0,
    isActive: true,
    expiryDate: ''
  });

  // Form states
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [aiAssistantQuery, setAiAssistantQuery] = useState('');
  const [aiAssistantMessages, setAiAssistantMessages] = useState<{role: 'user' | 'assistant', text: string}[]>([]);
  const [isAssistantThinking, setIsAssistantThinking] = useState(false);

  const handleAssistantSubmit = async (e?: React.FormEvent, forcedQuery?: string) => {
    if (e) e.preventDefault();
    const query = forcedQuery || aiAssistantQuery;
    if (!query.trim()) return;

    const userMsg = query;
    const currentMessages = [...aiAssistantMessages, { role: 'user' as const, text: userMsg }];
    setAiAssistantMessages(currentMessages);
    setAiAssistantQuery('');
    setIsAssistantThinking(true);

    try {
      // Gather context for performance queries
      const platformContext = {
        totalProducts: products.length,
        lowStockProducts: products.filter(p => p.stockLevel < 10).map(p => ({ name: p.name, stockLevel: p.stockLevel })),
        totalOrders: orders.length,
        totalRevenue: orders.reduce((acc, curr: any) => acc + curr.totalAmount, 0),
        userCount: users.length,
        systemHealth: 'Optimal',
        activeTab: activeSubTab
      };

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          messages: currentMessages,
          context: platformContext
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiAssistantMessages(prev => [...prev, { role: 'assistant', text: data.response }]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAssistantThinking(false);
    }
  };

  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [newProduct, setNewProduct] = useState({
    sku: '', name: '', description: '', price: 0, stockLevel: 0, categoryId: '',
    images: [] as string[],
    attributes: {} as Record<string, any>,
    variations: [] as any[]
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        product.sku.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesPrice = 
        (minPrice === '' || product.price >= minPrice) &&
        (maxPrice === '' || product.price <= maxPrice);
      
      const matchesStock = 
        minStock === '' || product.stockLevel >= minStock;

      const matchesCategory = 
        categoryIdFilter === '' || product.categoryId === categoryIdFilter;

      const matchesAttributes = () => {
        if (!attributeSearch) return true;
        const searchLower = attributeSearch.toLowerCase();
        
        const searchInObj = (obj: any): boolean => {
          if (!obj || typeof obj !== 'object') return false;
          return Object.entries(obj).some(([key, val]) => {
            if (key.toLowerCase().includes(searchLower)) return true;
            if (val === null || val === undefined) return false;
            if (typeof val === 'object') return searchInObj(val);
            return String(val).toLowerCase().includes(searchLower);
          });
        };
        
        return searchInObj(product.attributes);
      };
      
      return matchesSearch && matchesPrice && matchesStock && matchesCategory && matchesAttributes();
    });
  }, [products, searchQuery, minPrice, maxPrice, minStock, categoryIdFilter, attributeSearch]);

  useEffect(() => {
    if (isAddingProduct) {
      const errors = validateProduct(newProduct);
      const filteredErrors: Record<string, string> = {};
      Object.keys(errors).forEach(key => {
        if (touchedFields.has(key)) {
          filteredErrors[key] = errors[key];
        }
      });
      setFormErrors(filteredErrors);
    }
  }, [newProduct, touchedFields, isAddingProduct]);

  useEffect(() => {
    if (editingProduct) {
      const errors = validateProduct(editingProduct);
      const filteredErrors: Record<string, string> = {};
      Object.keys(errors).forEach(key => {
        if (touchedFields.has(key)) {
          filteredErrors[key] = errors[key];
        }
      });
      setFormErrors(filteredErrors);
    }
  }, [editingProduct, touchedFields]);

  const markTouched = (field: string) => {
    setTouchedFields(prev => new Set(prev).add(field));
  };

  useEffect(() => {
    fetchData();
    setSelectedProductIds(new Set());
  }, [activeSubTab, minPrice, maxPrice, minStock, categoryIdFilter]);

  useEffect(() => {
    const socket = io();
    socket.on('product:stock_update', (data: { productId: string, stockLevel: number }) => {
      setProducts(prevProducts => prevProducts.map(p => 
        p.id === data.productId ? { ...p, stockLevel: data.stockLevel } : p
      ));
    });
    return () => {
      socket.close();
    };
  }, []);

  const validateProduct = (product: any) => {
    const errors: Record<string, string> = {};
    if (!product.sku.trim()) errors.sku = 'SKU is required';
    if (!product.name.trim()) {
      errors.name = 'Name is required';
    } else if (product.name.length > 100) {
      errors.name = 'Name must be 100 characters or less';
    }
    if (!product.description.trim()) errors.description = 'Description is required';
    if (isNaN(product.price) || product.price < 0) errors.price = 'Valid price required';
    if (isNaN(product.stockLevel) || product.stockLevel < 0) errors.stockLevel = 'Valid stock level required';
    if (!product.categoryId) errors.categoryId = 'Category allocation required';
    if (!product.images || product.images.length === 0) errors.images = 'At least one image asset required';
    return errors;
  };

  useEffect(() => {
    if (!isAddingProduct && !editingProduct) {
      setTouchedFields(new Set());
      setFormErrors({});
    }
  }, [isAddingProduct, editingProduct]);

  const handleUserUpdate = async (id: string, role: string) => {
    try {
      const res = await fetch(`/api/admin/users/${id}/role`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        toast.success(`Role updated to ${role}`, {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Update failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error during sync');
    }
  };

  const handleUserStatusUpdate = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/users/${id}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success(`User status updated to ${status}`, {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Update failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error during sync');
    }
  };

  const handleUpdateFullUser = async (id: string, updates: Partial<User>) => {
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        toast.success(`Profile updated successfully`, {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
        fetchData();
        setIsUserModalOpen(false);
      } else {
        const err = await res.json();
        toast.error(err.error || 'Update failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error during sync');
    }
  };

  const handleUserDelete = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this user\'s access permanently?')) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
      else {
          const err = await res.json();
          toast.error(err.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateProduct(newProduct);
    if (Object.keys(errors).length > 0) {
      setTouchedFields(new Set(Object.keys(errors)));
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newProduct),
      });
      if (res.ok) {
        setIsAddingProduct(false);
        setNewProduct({ 
          sku: '', 
          name: '', 
          description: '', 
          price: 0, 
          stockLevel: 0, 
          categoryId: categories[0]?.id || '',
          images: [],
          attributes: {},
          variations: []
        });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAiInsights = async () => {
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/ai/admin-insights', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAiInsights(data.insights || []);
      }
    } catch (err) {
      console.error('AI Insight fetch failed:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const fetchReviewSentiment = async () => {
    setIsSentimentLoading(true);
    try {
      const res = await fetch('/api/ai/review-sentiment', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setReviewSentiment(data);
      }
    } catch (err) {
      console.error('Sentiment fetch failed:', err);
    } finally {
      setIsSentimentLoading(false);
    }
  };
 
  const handleBulkUpload = async () => {
    try {
      const data = JSON.parse(bulkUploadData);
      setIsBulkUploading(true);
      const res = await fetch('/api/admin/products/bulk/upload', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        toast.success(`Succesfully uploaded ${data.length} entities`);
        setIsBulkUploadModalOpen(false);
        setBulkUploadData('');
        // Refresh products
        const prodRes = await fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } });
        setProducts(await prodRes.json());
      } else {
        const err = await res.json();
        toast.error(err.error || 'Upload failed');
      }
    } catch (err) {
      toast.error('Invalid JSON format');
    } finally {
      setIsBulkUploading(false);
    }
  };

  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const handleSuggestDescription = async (isEditing: boolean, specificProduct?: any) => {
    const product = specificProduct || (isEditing ? editingProduct : newProduct);
    if (!product || !product.name) {
      toast.error('Specify product name for AI context');
      return;
    }
    
    setIsGeneratingDescription(true);
    try {
      const res = await fetch('/api/ai/suggest-description', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          name: product.name, 
          category: categories.find(c => c.id === product.categoryId)?.name || 'General',
          attributes: product.attributes 
        }),
      });
      
      if (res.ok) {
        const data = await res.json();
        if (isEditing) {
          const target = specificProduct || editingProduct;
          if (target) {
            setEditingProduct({ ...target, description: data.description });
          }
        } else {
          setNewProduct({ ...newProduct, description: data.description });
        }
        toast.success('Nexus AI: Marketing logic synthesized successfully');
      }
    } catch (err) {
      console.error('AI generation failed:', err);
      toast.error('Nexus AI encountered an analytical bottleneck.');
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      if (activeSubTab === 'overview') {
        const [prodRes, orderRes, catRes, reviewRes, userRes, couponRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/admin/orders', { headers }),
          fetch('/api/categories'),
          fetch('/api/admin/reviews', { headers }),
          fetch('/api/admin/users', { headers }),
          fetch('/api/admin/coupons', { headers })
        ]);
        
        const [prods, ords, cats, revs, usrs, cpns] = await Promise.all([
          prodRes.json(),
          orderRes.json(),
          catRes.json(),
          reviewRes.json(),
          userRes.json(),
          couponRes.json()
        ]);
        
        setProducts(prods);
        setOrders(ords);
        setCategories(cats);
        setReviews(revs);
        setUsers(usrs);
        setCoupons(cpns);
        if (aiInsights.length === 0) fetchAiInsights();
      } else if (activeSubTab === 'products') {
        const params = new URLSearchParams();
        if (minPrice !== '') params.append('minPrice', minPrice.toString());
        if (maxPrice !== '') params.append('maxPrice', maxPrice.toString());
        if (minStock !== '') params.append('minStock', minStock.toString());
        if (categoryIdFilter !== '') params.append('categoryId', categoryIdFilter);
        
        const prodRes = await fetch(`/api/products?${params.toString()}`);
        const catRes = await fetch('/api/categories');
        setProducts(await prodRes.json());
        const cats = await catRes.json();
        setCategories(cats);
        if (cats.length > 0 && !newProduct.categoryId) {
            setNewProduct(prev => ({ ...prev, categoryId: cats[0].id }));
        }
      } else if (activeSubTab === 'orders') {
        const orderRes = await fetch('/api/admin/orders', { headers });
        setOrders(await orderRes.json());
      } else if (activeSubTab === 'categories') {
        const catRes = await fetch('/api/categories');
        setCategories(await catRes.json());
      } else if (activeSubTab === 'reviews') {
        const reviewRes = await fetch('/api/admin/reviews', { headers });
        const revs = await reviewRes.json();
        setReviews(revs);
        if (!reviewSentiment) fetchReviewSentiment();
      } else if (activeSubTab === 'users') {
        const userRes = await fetch('/api/admin/users', { headers });
        setUsers(await userRes.json());
      } else if (activeSubTab === 'promotions') {
        const res = await fetch('/api/admin/coupons', { headers });
        const cpns = await res.json();
        setCoupons(cpns);
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus, skipConfirm = false) => {
    if (!skipConfirm && !confirm(`Are you sure you want to change order status to ${status}?`)) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchData();
        setViewingOrder(prev => prev ? { ...prev, status } : null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName) return;
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCategoryName }),
      });
      if (res.ok) {
        setIsAddingCategory(false);
        setNewCategoryName('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Are you sure? This may affect products in this category.')) return;
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewAction = async (id: string, action: 'approved' | 'rejected' | 'delete', reason?: string) => {
    try {
      if (action === 'delete') {
        if (!confirm('Permanently delete this review from the ledger?')) return;
        const res = await fetch(`/api/admin/reviews/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          fetchData();
          toast.success('Review purged from systems', {
            style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
          });
        }
      } else {
        const res = await fetch(`/api/admin/reviews/${id}/status`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: action, rejectionReason: reason }),
        });
        if (res.ok) {
          fetchData();
          toast.success(`Review status: ${action}`, {
            style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
          });
          if (action === 'rejected') setRejectingReview(null);
        }
      }
    } catch (err) {
      console.error('Review action failed:', err);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newCoupon),
      });
      if (res.ok) {
        setIsAddingCoupon(false);
        setNewCoupon({
          code: '',
          discountType: 'percentage',
          discountValue: 0,
          minOrderAmount: 0,
          isActive: true,
          expiryDate: ''
        });
        fetchData();
        toast.success('Coupon protocol initialized', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;
    try {
      const res = await fetch(`/api/admin/coupons/${editingCoupon.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingCoupon),
      });
      if (res.ok) {
        setEditingCoupon(null);
        fetchData();
        toast.success('Coupon revision applied', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Are you sure you want to terminate this coupon code?')) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchData();
        toast.success('Coupon terminated', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const salesData = [
    { name: 'Mon', sales: 4000 },
    { name: 'Tue', sales: 3000 },
    { name: 'Wed', sales: 2000 },
    { name: 'Thu', sales: 2780 },
    { name: 'Fri', sales: 1890 },
    { name: 'Sat', sales: 2390 },
    { name: 'Sun', sales: 3490 },
  ];

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const errors = validateProduct(editingProduct);
    if (Object.keys(errors).length > 0) {
      setTouchedFields(new Set(Object.keys(errors)));
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    try {
      const res = await fetch(`/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingProduct),
      });
      if (res.ok) {
        setEditingProduct(null);
        fetchData();
      } else {
        const err = await res.json();
        alert(`Update failed: ${err.error}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entity?')) return;
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchData();
        setSelectedProductIds(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedProductIds.size} entities?`)) return;
    try {
      const deletePromises = Array.from(selectedProductIds).map(id => 
        fetch(`/api/products/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
      );
      await Promise.all(deletePromises);
      setSelectedProductIds(new Set());
      fetchData();
    } catch (err) {
      console.error('Bulk deletion failed:', err);
    }
  };

  const handleBulkCategoryUpdate = async () => {
    if (!bulkCategoryId) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/products/bulk/category', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          productIds: Array.from(selectedProductIds), 
          categoryId: bulkCategoryId 
        }),
      });
      
      if (res.ok) {
        setIsBulkCategoryModalOpen(false);
        setBulkCategoryId('');
        setSelectedProductIds(new Set());
        await fetchData();
        toast.success('Bulk category update complete', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Bulk update failed');
      }
    } catch (err) {
      console.error('Bulk category update failed:', err);
      toast.error('Network error during bulk sync');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkPriceUpdate = async () => {
    if (bulkPriceValue === '') return;
    setIsLoading(true);
    try {
      const updatePromises = Array.from(selectedProductIds).map(async (id) => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        
        let newPrice = product.price;
        if (bulkPriceMode === 'fixed') {
          newPrice = Number(bulkPriceValue);
        } else {
          newPrice = product.price + (product.price * (Number(bulkPriceValue) / 100));
        }
        
        newPrice = Math.max(0, Math.round(newPrice * 100) / 100);

        return fetch(`/api/products/${id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...product, price: newPrice }),
        });
      });
      await Promise.all(updatePromises);
      setIsBulkPriceModalOpen(false);
      setBulkPriceValue('');
      setSelectedProductIds(new Set());
      await fetchData();
      toast.success('Prices updated successfully');
    } catch (err) {
      console.error('Bulk price update failed:', err);
      toast.error('Failed to update prices');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDiscountUpdate = async () => {
    if (bulkDiscountValue === '') return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/products/bulk/discount', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          productIds: Array.from(selectedProductIds), 
          discountType: bulkDiscountType, 
          discountValue: Number(bulkDiscountValue) 
        }),
      });

      if (res.ok) {
        setIsBulkDiscountModalOpen(false);
        setBulkDiscountValue('');
        setSelectedProductIds(new Set());
        await fetchData();
        toast.success('Bulk discount sync complete', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      } else {
        const err = await res.json();
        toast.error(err.error || 'Bulk discount failed');
      }
    } catch (err) {
      console.error('Bulk discount update failed:', err);
      toast.error('Network failure during bulk operation');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelectAll = (filteredProducts: Product[]) => {
    if (selectedProductIds.size === filteredProducts.length && filteredProducts.length > 0) {
      setSelectedProductIds(new Set());
    } else {
      setSelectedProductIds(new Set(filteredProducts.map(p => p.id)));
    }
  };

  const toggleProductSelection = (id: string) => {
    setSelectedProductIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Admin Analytics Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 bg-white border border-slate-200 rounded-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800">Operational Revenue Stream</h3>
              <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-widest">Global Transaction Volume / 7D</p>
            </div>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[9px] font-bold uppercase rounded-sm border border-indigo-100">+12.4%</span>
            </div>
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: 'none', 
                    borderRadius: '2px', 
                    color: '#fff',
                    fontSize: '10px',
                    fontWeight: 'bold'
                  }} 
                />
                <Area type="monotone" dataKey="sales" stroke="#4f46e5" fillOpacity={1} fill="url(#colorSales)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {[
            { label: 'Total Revenue', value: '₹42,500.00', icon: <DollarSign size={16} />, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Active Orders', value: orders.length, icon: <Clock size={16} />, color: 'bg-amber-50 text-amber-600' },
            { label: 'SKU Count', value: products.length, icon: <Package size={16} />, color: 'bg-indigo-50 text-indigo-600' },
            { label: 'System Health', value: 'Optimal', icon: <CheckCircle size={16} />, color: 'bg-blue-50 text-blue-600' },
          ].map((stat, i) => (
            <div key={i} className="flex-1 p-6 bg-white border border-slate-200 rounded-sm">
              <div className="flex justify-between items-start mb-2">
                <div className={`p-2 rounded-sm ${stat.color}`}>
                  {stat.icon}
                </div>
                <ArrowUpRight size={14} className="text-slate-300" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{stat.label}</p>
              <p className="text-xl font-mono font-bold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex bg-white border border-slate-200 rounded-sm overflow-hidden">
        {/* Sidebar Nav */}
        <div className="w-64 border-r border-slate-200 p-4 space-y-6 bg-slate-50/50 overflow-y-auto">
          {/* Core Operations */}
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-3 px-4">Core Operations</p>
            <div className="space-y-1">
              <button 
                onClick={() => setActiveSubTab('overview')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'overview' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <LayoutDashboard size={14} />
                Command Center
              </button>
              <button 
                onClick={() => setActiveSubTab('products')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'products' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Box size={14} />
                Inventory
              </button>
              <button 
                onClick={() => setActiveSubTab('categories')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'categories' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Tag size={14} />
                Taxonomy
              </button>
            </div>
          </div>

          {/* Sales & Logistics */}
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-3 px-4">Sales & Logistics</p>
            <div className="space-y-1">
              <button 
                onClick={() => setActiveSubTab('orders')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'orders' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <ClipboardList size={14} />
                Orders
              </button>
              <button 
                onClick={() => setActiveSubTab('promotions')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'promotions' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Zap size={14} />
                Promotions
              </button>
            </div>
          </div>

          {/* Customer Success */}
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-3 px-4">Insights & Users</p>
            <div className="space-y-1">
              <button 
                onClick={() => setActiveSubTab('users')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'users' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Users size={14} />
                Registry
              </button>
              <button 
                onClick={() => setActiveSubTab('reviews')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'reviews' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Star size={14} />
                Reviews
              </button>
              <button 
                onClick={() => setActiveSubTab('analytics')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'analytics' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Activity size={14} />
                Analytics
              </button>
            </div>
          </div>

          {/* Configuration */}
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-3 px-4">System Config</p>
            <div className="space-y-1">
              <button 
                onClick={() => setActiveSubTab('settings')}
                className={`w-full flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors ${activeSubTab === 'settings' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <Settings size={14} />
                Governance
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-8">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-slate-900">
                  {activeSubTab === 'overview' ? 'Master Control Hub' : activeSubTab === 'products' ? 'Catalog Management' : activeSubTab === 'orders' ? 'Order Logistics' : activeSubTab === 'categories' ? 'Category Architecture' : activeSubTab === 'reviews' ? 'Review Moderation' : activeSubTab === 'settings' ? 'Core Configuration' : activeSubTab === 'users' ? 'User Governance' : activeSubTab === 'analytics' ? 'System Intelligence' : 'Campaign Management'}
                </h2>
                <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-mono">
                  System Path: /root/admin/{activeSubTab}
                </p>
              </div>

              {activeSubTab === 'products' && selectedProductIds.size > 0 && (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 px-3 py-2 rounded-sm"
                >
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                    {selectedProductIds.size} Entities Selected
                  </span>
                  <div className="h-4 w-[1px] bg-indigo-200" />
                  <button 
                    onClick={() => setIsBulkCategoryModalOpen(true)}
                    className="text-[9px] font-bold text-slate-600 uppercase hover:text-indigo-600 transition-colors"
                  >
                    Reassign Category
                  </button>
                  <button 
                    onClick={() => setIsBulkPriceModalOpen(true)}
                    className="text-[9px] font-bold text-slate-600 uppercase hover:text-indigo-600 transition-colors"
                  >
                    Adjust Price
                  </button>
                  <button 
                    onClick={() => setIsBulkDiscountModalOpen(true)}
                    className="text-[9px] font-bold text-slate-600 uppercase hover:text-rose-600 transition-colors"
                  >
                    Bulk Discount
                  </button>
                  <button 
                    onClick={handleBulkDelete}
                    className="text-[9px] font-bold text-slate-600 hover:text-rose-600 transition-colors uppercase"
                  >
                    Purge
                  </button>
                </motion.div>
              )}
            </div>
            <div className="flex items-center gap-4">
              {activeSubTab === 'orders' && (
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Filter Logs (ID / User)..."
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      className="h-10 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-sm text-[10px] font-bold uppercase tracking-widest w-64 focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                  {orderSearchQuery && (
                    <button 
                      onClick={() => setOrderSearchQuery('')}
                      className="text-[9px] font-bold text-slate-400 uppercase hover:text-rose-600 transition-colors px-2 flex items-center gap-1"
                    >
                      <X size={10} /> Clear Search
                    </button>
                  )}
                </div>
              )}
              {activeSubTab === 'products' && (
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Search Entities..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-10 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-sm text-[10px] font-bold uppercase tracking-widest w-64 focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                  <button 
                    onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
                    className={`p-2 rounded-sm border transition-colors ${isFilterPanelOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'}`}
                    title="Toggle Filters"
                  >
                    <Filter size={16} />
                  </button>
                </div>
              )}
              {activeSubTab === 'products' && (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsBulkUploadModalOpen(true)}
                    className="bg-slate-900 text-indigo-400 border border-slate-800 px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-2 hover:bg-slate-800 transition-colors h-10"
                  >
                    <Upload size={14} />
                    Import
                  </button>
                  <button 
                    onClick={() => setIsAddingProduct(true)}
                    className="bg-indigo-600 text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-2 hover:bg-slate-900 transition-colors h-10"
                  >
                    <Plus size={14} />
                    Deploy New Entity
                  </button>
                </div>
              )}
              {activeSubTab === 'categories' && (
                <button 
                  onClick={() => setIsAddingCategory(true)}
                  className="bg-indigo-600 text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-2 hover:bg-slate-900 transition-colors h-10"
                >
                  <Plus size={14} />
                  Construct Category
                </button>
              )}
              {activeSubTab === 'reviews' && (
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Search Reviews (User / Product)..."
                      value={reviewSearchQuery}
                      onChange={(e) => setReviewSearchQuery(e.target.value)}
                      className="h-10 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-sm text-[10px] font-bold uppercase tracking-widest w-64 focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Sort By:</label>
                    <select 
                      value={reviewSortOption}
                      onChange={(e) => setReviewSortOption(e.target.value as any)}
                      className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-indigo-600 transition-colors"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="highest">Highest Rating</option>
                      <option value="lowest">Lowest Rating</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {activeSubTab === 'products' && isFilterPanelOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-8 p-4 bg-slate-50 border border-slate-200 rounded-sm overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Min Price</label>
                  <input 
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Max Price</label>
                  <input 
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder="Any"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Min Stock</label>
                  <input 
                    type="number"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value === '' ? '' : parseInt(e.target.value))}
                    className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Category</label>
                  <select 
                    value={categoryIdFilter}
                    onChange={(e) => setCategoryIdFilter(e.target.value)}
                    className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">All Categories</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Attributes (Key/Val)</label>
                  <input 
                    type="text"
                    value={attributeSearch}
                    onChange={(e) => setAttributeSearch(e.target.value)}
                    className="w-full h-8 px-2 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder="Search metadata..."
                  />
                </div>
                <div className="flex items-end">
                  <button 
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice('');
                      setMinStock('');
                      setCategoryIdFilter('');
                      setAttributeSearch('');
                    }}
                    className="text-[9px] font-bold text-slate-400 uppercase hover:text-rose-600 transition-colors py-2"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {isLoading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeSubTab === 'overview' && (
                <motion.div 
                  key="overview-dashboard"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="space-y-8"
                >
                  {/* Master View Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { 
                        label: 'Gross Volume', 
                        value: `₹${orders.reduce((acc, curr: any) => acc + curr.totalAmount, 0).toLocaleString()}`, 
                        trend: '+14% Period Growth', 
                        icon: <Activity size={16} />, 
                        color: 'text-indigo-600',
                        bg: 'bg-indigo-50'
                      },
                      { 
                        label: 'Fulfillment Pipeline', 
                        value: orders.filter((o: any) => o.status !== OrderStatus.Delivered).length, 
                        trend: 'Active Transactions', 
                        icon: <Zap size={16} />, 
                        color: 'text-amber-600',
                        bg: 'bg-amber-50'
                      },
                      { 
                        label: 'Catalog Density', 
                        value: products.length, 
                        trend: 'Registered SKUs', 
                        icon: <Package size={16} />, 
                        color: 'text-emerald-600',
                        bg: 'bg-emerald-50'
                      },
                      { 
                        label: 'User Base', 
                        value: users.length, 
                        trend: 'Registered Identities', 
                        icon: <Users size={16} />, 
                        color: 'text-blue-600',
                        bg: 'bg-blue-50'
                      }
                    ].map((stat, i) => (
                      <div key={i} className="p-5 bg-white border border-slate-100 rounded-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                          <div className={`p-2 rounded-sm ${stat.bg} ${stat.color}`}>
                            {stat.icon}
                          </div>
                          <span className="text-[8px] font-bold uppercase tracking-widest text-slate-300">Live Meta</span>
                        </div>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">{stat.label}</p>
                        <h4 className="text-xl font-mono font-bold text-slate-900 mb-2">{stat.value}</h4>
                        <p className="text-[8px] font-bold uppercase tracking-tighter text-slate-400 flex items-center gap-1">
                          <CheckCircle size={8} className="text-emerald-500" /> {stat.trend}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Nexus AI Command Console */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 p-8 bg-white border border-slate-200 rounded-sm shadow-sm relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 -mr-16 -mt-16 rounded-full blur-3xl group-hover:bg-indigo-100/50 transition-colors" />
                      
                      <div className="flex items-center gap-4 mb-6 relative z-10">
                        <div className="w-12 h-12 bg-slate-900 rounded-sm flex items-center justify-center text-indigo-400">
                          <Terminal size={24} />
                        </div>
                        <div>
                          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-900">Nexus Command Console</h3>
                          <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">Natural language system interface</p>
                        </div>
                      </div>

                      <div className="space-y-4 mb-8 relative z-10">
                        <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
                          Execute high-level analytical queries against the platform's core metrics. 
                          Our generative engine synthesizes real-time logistical data to provide deep performance narratives.
                        </p>
                        
                        <div className="flex flex-wrap gap-2">
                          {[
                            "Analyze low stock impact",
                            "Calculate burn rate",
                            "Review revenue trends",
                            "Evaluate system efficiency",
                            "Predictive fulfillment delay"
                          ].map(query => (
                            <button 
                              key={query}
                              onClick={() => {
                                setIsAiAssistantOpen(true);
                                handleAssistantSubmit(undefined, query);
                              }}
                              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-sm text-[8px] font-bold uppercase tracking-widest text-slate-500 hover:bg-slate-900 hover:text-indigo-400 hover:border-slate-800 transition-all"
                            >
                              {query}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 relative z-10">
                        <div className="flex-1 h-12 bg-slate-50 border border-slate-200 rounded-sm flex items-center px-4 group/input focus-within:border-indigo-600 transition-colors">
                          <Sparkles size={14} className="text-slate-400 mr-3" />
                          <input 
                            id="console-input"
                            type="text" 
                            placeholder="Query platform performance..."
                            className="bg-transparent border-none text-[10px] font-bold uppercase tracking-widest text-slate-900 w-full focus:outline-none placeholder:text-slate-300"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                const val = (e.currentTarget as HTMLInputElement).value;
                                if (val) {
                                  setIsAiAssistantOpen(true);
                                  handleAssistantSubmit(undefined, val);
                                  (e.currentTarget as HTMLInputElement).value = '';
                                }
                              }
                            }}
                          />
                        </div>
                        <button 
                          onClick={() => {
                            const input = document.getElementById('console-input') as HTMLInputElement;
                            if (input && input.value) {
                              setIsAiAssistantOpen(true);
                              handleAssistantSubmit(undefined, input.value);
                              input.value = '';
                            }
                          }}
                          className="h-12 px-6 bg-slate-900 text-indigo-400 text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm hover:bg-indigo-600 hover:text-white transition-all shadow-lg active:scale-95"
                        >
                          Execute
                        </button>
                      </div>
                    </div>

                    {/* Quick System Health */}
                    <div className="p-8 bg-indigo-600 text-white rounded-sm shadow-xl flex flex-col justify-between relative overflow-hidden">
                       <div className="absolute bottom-0 right-0 w-64 h-64 bg-white/5 blur-3xl -mb-32 -mr-32" />
                       
                       <div className="relative z-10">
                         <div className="flex justify-between items-start mb-6">
                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">Core Vitality</span>
                            <div className="flex items-center gap-2">
                               <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                               <span className="text-[8px] font-black uppercase tracking-widest">Active State</span>
                            </div>
                         </div>
                         <h4 className="text-2xl font-mono font-black mb-1">99.98%</h4>
                         <p className="text-[9px] font-bold uppercase tracking-widest opacity-70 mb-8">System Connectivity Uptime</p>
                       </div>

                       <div className="space-y-4 relative z-10">
                          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                             <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: '88%' }}
                              className="h-full bg-white" 
                             />
                          </div>
                          <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-[0.2em]">
                             <span>Latency Response</span>
                             <span>24ms</span>
                          </div>
                       </div>
                    </div>
                  </div>

                  {/* AI Nexus Insights */}
                  <div className="p-6 bg-slate-900 rounded-sm border border-slate-800 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[100px] -mr-32 -mt-32 group-hover:bg-indigo-500/20 transition-all duration-1000" />
                    
                    <div className="flex items-center justify-between mb-8 relative z-10">
                      <div>
                        <h3 className="text-[11px] font-bold uppercase tracking-[0.3em] text-indigo-400 mb-1">Nexus Intelligence Stream</h3>
                        <p className="text-[9px] text-slate-500 uppercase tracking-widest">Real-time heuristics & predictive analysis</p>
                      </div>
                      <div className="flex items-center gap-4">
                        {isAiLoading && (
                          <div className="flex items-center gap-2">
                             <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                             <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest">Syncing Nodes...</span>
                          </div>
                        )}
                        <button 
                          onClick={fetchAiInsights}
                          disabled={isAiLoading}
                          className="px-3 py-1 bg-slate-800 text-slate-300 border border-slate-700 text-[8px] font-bold uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-50"
                        >
                          Recalibrate Insights
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                      {aiInsights.length > 0 ? aiInsights.map((insight, idx) => (
                        <motion.div 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          key={idx} 
                          className="p-4 bg-slate-800/50 border border-slate-700/50 rounded-sm hover:border-indigo-500/50 transition-all"
                        >
                          <div className="flex justify-between items-start mb-3">
                            <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-tighter ${
                              insight.impact === 'High' ? 'bg-rose-500/20 text-rose-400' : 
                              insight.impact === 'Medium' ? 'bg-amber-500/20 text-amber-400' : 
                              'bg-indigo-500/20 text-indigo-400'
                            }`}>
                              Impact: {insight.impact}
                            </span>
                            <Sparkles size={12} className="text-indigo-400" />
                          </div>
                          <h4 className="text-[10px] font-black text-white uppercase tracking-tight mb-2 leading-tight">
                            {insight.title}
                          </h4>
                          <p className="text-[9px] text-slate-400 mb-4 leading-relaxed font-medium">
                            {insight.description}
                          </p>
                          <div className="pt-3 border-t border-slate-700/50">
                            <p className="text-[8px] font-bold uppercase tracking-widest text-indigo-300 flex items-center gap-2">
                              <ArrowRight size={10} /> {insight.action}
                            </p>
                          </div>
                        </motion.div>
                      )) : (
                        Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="h-40 bg-slate-800/20 border border-slate-700/30 rounded-sm animate-pulse" />
                        ))
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Stream */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900 flex items-center gap-2">
                          <Clock size={12} className="text-indigo-600" />
                          Recent Logistics Stream
                        </h3>
                        <button 
                          onClick={() => setActiveSubTab('orders')}
                          className="text-[9px] font-bold uppercase text-indigo-600 hover:text-slate-900 transition-colors flex items-center gap-1"
                        >
                          View Full Ledger <ArrowRight size={10} />
                        </button>
                      </div>
                      
                      <div className="bg-white border border-slate-100 rounded-sm divide-y divide-slate-50">
                        {orders.slice(0, 5).length === 0 ? (
                          <div className="p-12 text-center text-slate-300 italic text-[10px] uppercase font-bold tracking-widest">No recent transactions recorded</div>
                        ) : (
                          orders.slice(0, 5).map(order => (
                            <div key={order.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-sm bg-slate-50 flex items-center justify-center border border-slate-100">
                                  <DollarSign size={14} className="text-slate-400" />
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold text-slate-900">{order.id.slice(0, 8).toUpperCase()}</p>
                                  <p className="text-[9px] text-slate-400 font-mono italic">{new Date(order.createdAt).toLocaleDateString()} / {order.status}</p>
                                </div>
                              </div>
                              <span className="text-xs font-mono font-bold text-indigo-600">₹{order.totalAmount.toFixed(2)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Quick Access Grid */}
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900 flex items-center gap-2">
                        <Zap size={12} className="text-amber-500" />
                        Infrastructure Shortcuts
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                          { label: 'Inventory', tab: 'products', icon: <Box size={14} /> },
                          { label: 'Tactical', tab: 'orders', icon: <ClipboardList size={14} /> },
                          { label: 'Taxonomy', tab: 'categories', icon: <Tag size={14} /> },
                          { label: 'Registry', tab: 'users', icon: <Users size={14} /> },
                          { label: 'Promos', tab: 'promotions', icon: <Zap size={14} /> },
                          { label: 'Reviews', tab: 'reviews', icon: <Star size={14} /> },
                          { label: 'Stats', tab: 'analytics', icon: <Activity size={14} /> },
                          { label: 'Config', tab: 'settings', icon: <Settings size={14} /> },
                        ].map((btn) => (
                          <button 
                            key={btn.tab}
                            onClick={() => setActiveSubTab(btn.tab as any)}
                            className="p-4 bg-slate-50 hover:bg-indigo-600 hover:text-white border border-slate-200 rounded-sm transition-all group text-left"
                          >
                            <div className="mb-3 text-indigo-600 group-hover:text-white transition-colors">{btn.icon}</div>
                            <p className="text-[9px] font-bold uppercase tracking-widest">{btn.label}</p>
                            <p className="text-[8px] opacity-60 mt-1 uppercase tracking-tighter">Navigate Module</p>
                          </button>
                        ))}
                      </div>

                      <div className="p-5 bg-indigo-900 rounded-sm text-white space-y-3 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                          <Shield size={64} />
                        </div>
                        <h4 className="text-[10px] font-bold uppercase tracking-widest">Protocol Status</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[9px] border-b border-white/10 pb-2">
                            <span className="opacity-60 flex items-center gap-2 font-mono"><Activity size={10} /> Latency</span>
                            <span className="font-bold">12ms</span>
                          </div>
                          <div className="flex justify-between items-center text-[9px] border-b border-white/10 pb-2">
                            <span className="opacity-60 flex items-center gap-2 font-mono"><Zap size={10} /> Utilization</span>
                            <span className="font-bold">2.4%</span>
                          </div>
                          <div className="flex justify-between items-center text-[9px]">
                            <span className="opacity-60 flex items-center gap-2 font-mono"><ShieldCheck size={10} /> Firewall</span>
                            <span className="font-bold text-emerald-400 uppercase">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'products' && (
                <motion.div 
                  key="products-table"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="overflow-x-auto"
                >
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="py-4 px-2 w-8">
                          <input 
                            type="checkbox" 
                            className="w-3 h-3 accent-indigo-600 cursor-pointer"
                            checked={selectedProductIds.size > 0 && selectedProductIds.size === filteredProducts.length}
                            onChange={() => toggleSelectAll(filteredProducts)}
                          />
                        </th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Entity Details</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Identifier</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Attributes</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Price</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Inventory</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">AI Context</th>
                        <th className="py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredProducts.map(product => (
                        <tr key={product.id} className={`group hover:bg-slate-50/50 transition-colors ${selectedProductIds.has(product.id) ? 'bg-indigo-50/20' : ''}`}>
                          <td className="py-4 px-2">
                            <input 
                              type="checkbox" 
                              className="w-3 h-3 accent-indigo-600 cursor-pointer"
                              checked={selectedProductIds.has(product.id)}
                              onChange={() => toggleProductSelection(product.id)}
                            />
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <img src={product.images[0]} className="w-10 h-10 object-cover rounded-sm border border-slate-200" />
                              <span className="text-xs font-bold text-slate-900">{product.name}</span>
                            </div>
                          </td>
                          <td className="py-4 font-mono text-[10px] text-slate-500">{product.sku}</td>
                          <td className="py-4">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {Object.keys(product.attributes).length > 0 ? (
                                Object.keys(product.attributes).map((key, i) => (
                                  <span key={key} className="text-[8px] font-bold uppercase tracking-tighter text-slate-400 bg-slate-100 px-1 rounded-sm">
                                    {key}{i < Object.keys(product.attributes).length - 1 ? '' : ''}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[8px] font-bold uppercase tracking-tighter text-slate-300 italic">None</span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 font-mono text-xs text-indigo-600 font-bold">₹{product.price}</td>
                          <td className="py-4">
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${product.stockLevel > 10 ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                                <span className="text-[10px] font-mono font-bold text-slate-600">{product.stockLevel} units</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <button 
                              onClick={() => {
                                setEditingProduct(product);
                                handleSuggestDescription(true, product);
                              }}
                              disabled={isGeneratingDescription}
                              className={`p-1.5 rounded-sm transition-all shadow-sm border disabled:opacity-50 ${
                                isGeneratingDescription && editingProduct?.id === product.id 
                                  ? 'bg-indigo-600 text-white border-indigo-600' 
                                  : 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-slate-900 hover:text-white'
                              }`}
                              title="Synthesize Marketing Copy"
                            >
                              {isGeneratingDescription && editingProduct?.id === product.id ? <Clock size={12} className="animate-spin" /> : <Sparkles size={12} />}
                            </button>
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => setEditingProduct(product)}
                                className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button onClick={() => handleDeleteProduct(product.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}

              {activeSubTab === 'orders' && (
                <motion.div 
                  key="orders-table"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  {orders.filter(order => {
                    const query = orderSearchQuery.toLowerCase();
                    return order.id.toLowerCase().includes(query) || 
                           order.userId.toLowerCase().includes(query) ||
                           order.items?.some(item => 
                             item.productName?.toLowerCase().includes(query) || 
                             item.productId.toLowerCase().includes(query)
                           );
                  }).length === 0 ? (
                    <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-sm">
                      <AlertCircle size={32} className="mx-auto mb-4 text-slate-200" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Zero transactions recorded in log</p>
                    </div>
                  ) : (
                    orders.filter(order => {
                      const query = orderSearchQuery.toLowerCase();
                      return order.id.toLowerCase().includes(query) || 
                             order.userId.toLowerCase().includes(query) ||
                             order.items?.some(item => 
                               item.productName?.toLowerCase().includes(query) || 
                               item.productId.toLowerCase().includes(query)
                             );
                    }).map(order => (
                      <div key={order.id} className="p-4 border border-slate-200 rounded-sm hover:border-slate-300 transition-colors flex items-center justify-between bg-white">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-slate-50 rounded-sm">
                            <ClipboardList size={18} className="text-slate-400" />
                          </div>
                          <div>
                            <p className="text-[10px] font-mono text-slate-400 mb-1">TX_ID: {order.id.split('-')[0].toUpperCase()}</p>
                            <p className="text-xs font-bold text-slate-900">User: {order.userId}</p>
                          </div>
                        </div>
                        <div className="flex gap-12 items-center">
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Status</p>
                            <div className="relative group">
                              <div className={`flex items-center gap-1.5 pl-2 pr-1 py-1 text-[9px] font-bold uppercase rounded-sm border transition-all pointer-events-none ${
                                order.status === OrderStatus.Delivered ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                order.status === OrderStatus.Cancelled ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                order.status === OrderStatus.Shipped ? 'bg-blue-50 text-blue-600 border-blue-100' :
                                order.status === OrderStatus.Processing ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                                'bg-amber-50 text-amber-600 border-amber-100'
                              }`}>
                                {React.createElement(STATUS_META[order.status]?.icon || Clock, { size: 10 })}
                                <span>{order.status}</span>
                                <ChevronDown size={8} className="opacity-40" />
                              </div>
                              <select 
                                value={order.status}
                                onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                                className="absolute inset-0 opacity-0 cursor-pointer w-full"
                              >
                                {Object.values(OrderStatus).map(status => (
                                  <option key={status} value={status} className="bg-white text-slate-900">{status}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Contract Value</p>
                            <p className="text-sm font-mono font-bold text-slate-900">₹{order.totalAmount.toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                             {(order.status === OrderStatus.Pending || order.status === OrderStatus.Processing) && (
                               <button 
                                 onClick={() => {
                                   setViewingOrder(order);
                                   // Optionally scroll to tracking section in next tick if we want
                                 }}
                                 className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-sm transition-all"
                                 title="Ship Order"
                               >
                                 <Truck size={14} />
                               </button>
                             )}
                             <button 
                               onClick={async () => {
                                 try {
                                   const res = await fetch(`/api/admin/orders/${order.id}/notify`, {
                                     method: 'POST',
                                     headers: { 'Authorization': `Bearer ${token}` }
                                   });
                                   if (res.ok) {
                                     toast.success('OmniChannel Dispatch Successful', {
                                       style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
                                     });
                                   }
                                 } catch (err) {
                                   toast.error('Signal Disruption');
                                 }
                               }}
                               className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                               title="Send Notification"
                             >
                               <Mail size={16} />
                             </button>
                             <button 
                               onClick={() => setViewingOrder(order)}
                               className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                             >
                               <ChevronRight size={18} />
                             </button>
                           </div>
                        </div>
                      </div>
                    ))
                  )}
                </motion.div>
              )}

              {activeSubTab === 'categories' && (
                <motion.div 
                  key="categories-grid"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  {categories.map(category => (
                    <div key={category.id} className="p-6 border border-slate-200 rounded-sm bg-white hover:border-indigo-200 transition-colors group relative">
                      <button 
                        onClick={() => handleDeleteCategory(category.id)}
                        className="absolute top-4 right-4 p-2 text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all shadow-sm rounded-sm bg-white border border-slate-100"
                      >
                        <Trash2 size={12} />
                      </button>
                      <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-slate-50 rounded-sm text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                          <Tag size={20} />
                        </div>
                        <span className="text-[9px] font-mono text-slate-300">CAT_{category.id.slice(0, 4)}</span>
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900 mb-2">{category.name}</h4>
                      <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed italic">System hierarchy node for classification and inventory allocation.</p>
                    </div>
                  ))}
                </motion.div>
              )}

              {activeSubTab === 'reviews' && (
                <motion.div 
                  key="reviews-ledger"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* AI Sentiment Analysis Header */}
                  {reviewSentiment && (
                    <div className="p-6 bg-white border border-indigo-100 rounded-sm shadow-sm flex flex-col md:flex-row gap-8 items-center overflow-hidden relative group">
                      <div className="absolute top-0 right-0 w-24 h-full bg-indigo-50/30 -mr-6 skew-x-12 group-hover:bg-indigo-50/50 transition-colors" />
                      
                      <div className="flex flex-col items-center">
                        <div className="relative w-20 h-20 flex items-center justify-center">
                          <svg className="w-20 h-20 -rotate-90">
                            <circle cx="40" cy="40" r="36" fill="transparent" stroke="#f1f5f9" strokeWidth="6" />
                            <circle 
                              cx="40" cy="40" r="36" fill="transparent" stroke={reviewSentiment.score > 70 ? "#10b981" : reviewSentiment.score > 40 ? "#f59e0b" : "#ef4444"} 
                              strokeWidth="6" strokeDasharray={`${2 * Math.PI * 36}`} 
                              strokeDashoffset={`${2 * Math.PI * 36 * (1 - reviewSentiment.score / 100)}`} 
                              strokeLinecap="round" 
                              className="transition-all duration-1000"
                            />
                          </svg>
                          <span className="absolute text-sm font-black text-slate-900">{reviewSentiment.score}%</span>
                        </div>
                        <span className="text-[8px] font-bold uppercase tracking-widest text-slate-400 mt-2">Sentiment Sync</span>
                      </div>

                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                        <div className="space-y-3">
                          <h5 className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 flex items-center gap-2">
                            <CheckCircle size={12} /> Synergy Points
                          </h5>
                          <div className="flex flex-wrap gap-2">
                            {reviewSentiment.positiveThemes.map((theme, i) => (
                              <span key={i} className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[9px] font-bold rounded-sm border border-emerald-100">
                                {theme}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h5 className="text-[10px] font-bold uppercase tracking-widest text-rose-600 flex items-center gap-2">
                            <AlertCircle size={12} /> Friction Nodes
                          </h5>
                          <div className="flex flex-wrap gap-2">
                            {reviewSentiment.negativeThemes.map((theme, i) => (
                              <span key={i} className="px-2 py-1 bg-rose-50 text-rose-700 text-[9px] font-bold rounded-sm border border-rose-100">
                                {theme}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-center md:items-end gap-2">
                        <button 
                          onClick={fetchReviewSentiment}
                          disabled={isSentimentLoading}
                          className="px-4 py-2 bg-slate-900 text-indigo-400 border border-slate-800 text-[9px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-50 flex items-center gap-2"
                        >
                          {isSentimentLoading ? <Clock size={12} className="animate-spin" /> : <Sparkles size={12} />}
                          Recalibrate
                        </button>
                        <span className="text-[7px] text-slate-400 uppercase font-mono">Last analysis: {new Date().toLocaleTimeString()}</span>
                      </div>
                    </div>
                  )}

                  {reviews.length === 0 ? (
                    <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-sm bg-slate-50/50">
                      <MessageCircle size={32} className="mx-auto mb-4 text-slate-200" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Review Ledger is currently void</p>
                    </div>
                  ) : (
                    [...reviews]
                      .sort((a, b) => {
                        if (reviewSortOption === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                        if (reviewSortOption === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                        if (reviewSortOption === 'highest') return b.rating - a.rating;
                        if (reviewSortOption === 'lowest') return a.rating - b.rating;
                        return 0;
                      })
                      .filter(review => {
                        const query = reviewSearchQuery.toLowerCase();
                        return review.userName?.toLowerCase().includes(query) || 
                               review.productName?.toLowerCase().includes(query);
                      })
                      .map(review => (
                      <div key={review.id} className={`p-6 bg-white border rounded-sm transition-all group relative overflow-hidden ${
                        review.status === 'approved' ? 'border-emerald-200' : 
                        review.status === 'rejected' ? 'border-rose-200' : 
                        'border-slate-200 hover:border-slate-300'
                      }`}>
                        {/* Status Accent Strip */}
                        <div className={`absolute top-0 left-0 w-1 h-full ${
                          review.status === 'approved' ? 'bg-emerald-500' : 
                          review.status === 'rejected' ? 'bg-rose-500' : 
                          'bg-amber-400'
                        }`} />

                        <div className="flex justify-between items-start mb-4">
                          <div className="flex gap-4">
                            <div className="w-10 h-10 bg-slate-50 flex items-center justify-center rounded-sm border border-slate-100 text-indigo-600">
                                <UserIcon size={18} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <h4 className="text-xs font-bold text-slate-900">{review.userName}</h4>
                                    <span className="text-[8px] font-mono text-slate-300 uppercase">UID: {review.userId.slice(0, 8)}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={10} className={i < review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />
                                    ))}
                                    <span className="text-[9px] font-bold text-slate-400 ml-2 uppercase tracking-widest">On {review.productName}</span>
                                </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {review.status === 'pending' ? (
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-1 bg-amber-50 text-amber-600 border border-amber-100 text-[8px] font-bold uppercase tracking-widest rounded-sm flex items-center gap-1">
                                  <Clock size={10} /> Pending
                                </span>
                                <div className="h-4 w-px bg-slate-100 mx-1" />
                                <button 
                                  onClick={() => handleReviewAction(review.id, 'approved')}
                                  className="px-3 py-1.5 bg-emerald-50 text-emerald-600 text-[9px] font-bold uppercase tracking-widest border border-emerald-100 rounded-sm hover:bg-emerald-600 hover:text-white transition-all"
                                >
                                  Approve
                                </button>
                                <button 
                                  onClick={() => {
                                    setRejectingReview(review);
                                    setRejectionReason('');
                                  }}
                                  className="px-3 py-1.5 bg-rose-50 text-rose-600 text-[9px] font-bold uppercase tracking-widest border border-rose-100 rounded-sm hover:bg-rose-600 hover:text-white transition-all"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                                <span className={`px-2 py-1 text-[8px] font-bold uppercase tracking-widest rounded-sm border flex items-center gap-1 ${
                                  review.status === 'approved' 
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                    : 'bg-rose-50 text-rose-600 border-rose-100'
                                }`}>
                                    {review.status === 'approved' ? <CheckCircle size={10} /> : <XCircle size={10} />}
                                    {review.status}
                                </span>
                            )}
                            <div className="h-4 w-px bg-slate-100 mx-1" />
                            <button 
                                onClick={() => handleReviewAction(review.id, 'delete')}
                                className="p-2 text-slate-300 hover:text-rose-600 transition-colors"
                                title="Purge Record"
                            >
                                <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 p-3 rounded-sm border border-slate-100 font-medium italic">
                            "{review.comment}"
                        </p>
                        {review.status === 'rejected' && review.rejectionReason && (
                          <div className="mt-3 p-3 bg-rose-50 border border-rose-100 rounded-sm">
                            <p className="text-[9px] font-bold uppercase text-rose-600 tracking-widest mb-1 flex items-center gap-1">
                              <XCircle size={10} /> Rejection Reason
                            </p>
                            <p className="text-[10px] text-rose-700 font-medium italic">"{review.rejectionReason}"</p>
                          </div>
                        )}
                        <div className="mt-4 flex items-center justify-between">
                            <span className="text-[8px] font-mono text-slate-400 uppercase tracking-widest">Logged: {new Date(review.createdAt).toLocaleString()}</span>
                            <div className="flex items-center gap-1 text-[8px] font-bold text-slate-300 uppercase tracking-tighter">
                                <ShieldCheck size={10} /> Authenticated Transaction Review
                            </div>
                        </div>
                      </div>
                    ))
                  )}
                </motion.div>
              )}

              {activeSubTab === 'settings' && (
                <motion.div 
                  key="settings-panel"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-2xl space-y-8"
                >
                  <div className="grid grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 border-b border-indigo-100 pb-2">Environmental Parameters</h4>
                      
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Platform Name</label>
                        <input 
                          type="text" 
                          value={settings.siteName}
                          onChange={e => setSettings({...settings, siteName: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Base Currency</label>
                        <select 
                          value={settings.currency}
                          onChange={e => setSettings({...settings, currency: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        >
                          <option value="INR">INR - Indian Rupee (Default)</option>
                          <option value="USD">USD - US Dollar</option>
                          <option value="EUR">EUR - Euro</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Support Email</label>
                        <input 
                          type="email" 
                          value={settings.supportEmail}
                          onChange={e => setSettings({...settings, supportEmail: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Order ID Prefix</label>
                        <input 
                          type="text" 
                          value={settings.orderPrefix}
                          onChange={e => setSettings({...settings, orderPrefix: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-bold font-mono"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Taxation Rate (%)</label>
                          <input 
                            type="number" 
                            value={settings.taxRate}
                            onChange={e => setSettings({...settings, taxRate: parseInt(e.target.value)})}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Logistics Fee</label>
                          <input 
                            type="number" 
                            value={settings.shippingFee}
                            onChange={e => setSettings({...settings, shippingFee: parseInt(e.target.value)})}
                            className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 border-b border-indigo-100 pb-2">Operational Toggles</h4>
                      
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-sm space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Demo Sandbox Mode</p>
                            <p className="text-[8px] text-slate-400 uppercase tracking-tighter">Skip Actual Payment Gateway</p>
                          </div>
                          <button 
                            onClick={() => setSettings({...settings, demoMode: !settings.demoMode})}
                            className={`w-10 h-5 rounded-full transition-all relative ${settings.demoMode ? 'bg-indigo-600' : 'bg-slate-300'}`}
                          >
                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.demoMode ? 'left-6' : 'left-1'}`} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Maintenance Protocol</p>
                            <p className="text-[8px] text-slate-400 uppercase tracking-tighter">Disable Public Accessibility</p>
                          </div>
                          <button 
                            onClick={() => setSettings({...settings, maintenanceMode: !settings.maintenanceMode})}
                            className={`w-10 h-5 rounded-full transition-all relative ${settings.maintenanceMode ? 'bg-rose-600' : 'bg-slate-300'}`}
                          >
                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.maintenanceMode ? 'left-6' : 'left-1'}`} />
                          </button>
                        </div>
                      </div>

                      <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-sm">
                        <p className="text-[9px] text-indigo-600 font-bold uppercase leading-relaxed">
                          <Shield size={12} className="inline mr-1" />
                          Security Note: These parameters affect global environment behavior. Audit logs are preserved.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 flex justify-end">
                    <button 
                      onClick={() => {
                        toast.success('Configuration Synchronized', {
                          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
                        });
                      }}
                      className="h-12 px-8 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-all flex items-center gap-2 group"
                    >
                      Sync Configuration
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'users' && (
                <motion.div 
                  key="users-registry"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="space-y-4"
                >
                  <div className="bg-white border border-slate-200 rounded-sm overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Account Identity</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Auth Tier</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status Protocol</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Registration Date</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Administrative Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map(user => (
                          <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-indigo-100 border border-indigo-200 rounded-sm flex items-center justify-center text-indigo-600 font-bold text-[10px]">
                                  {user.name.charAt(0)}
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-slate-900">{user.name}</p>
                                  <p className="text-[10px] text-slate-400 lowercase font-mono">{user.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="relative inline-block w-full max-w-[140px]">
                                <select 
                                  value={user.role}
                                  onChange={(e) => handleUserUpdate(user.id, e.target.value)}
                                  className={`appearance-none w-full text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-sm border focus:outline-none transition-all cursor-pointer ${
                                    user.role === UserRole.Admin 
                                      ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                                      : user.role === UserRole.Support 
                                        ? 'bg-amber-50 border-amber-200 text-amber-600' 
                                        : 'bg-slate-50 border-slate-200 text-slate-600'
                                  } hover:border-indigo-400`}
                                  disabled={currentUser.id === user.id}
                                >
                                  {Object.values(UserRole).map(role => (
                                    <option key={role} value={role} className="bg-white text-slate-900">{role}</option>
                                  ))}
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                  <ChevronDown size={10} />
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <div className="relative inline-block w-full max-w-[140px]">
                                <select 
                                  value={user.status}
                                  onChange={(e) => handleUserStatusUpdate(user.id, e.target.value)}
                                  className={`appearance-none w-full text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-sm border focus:outline-none transition-all cursor-pointer ${
                                    user.status === 'Enabled' 
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600' 
                                      : 'bg-rose-50 border-rose-200 text-rose-600'
                                  } hover:border-indigo-400`}
                                  disabled={currentUser.id === user.id}
                                >
                                  <option value="Enabled" className="bg-white text-slate-900">Enabled</option>
                                  <option value="Disabled" className="bg-white text-slate-900">Disabled</option>
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                  <ChevronDown size={10} />
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <span className="text-[10px] font-mono text-slate-400 uppercase">{new Date(user.createdAt).toLocaleDateString()}</span>
                            </td>
                            <td className="py-4 px-6 text-right">
                              <div className="flex justify-end gap-2">
                                <button 
                                  onClick={() => {
                                    setViewingUser(user);
                                    setIsUserModalOpen(true);
                                  }}
                                  className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                                  title="View Full Profile"
                                >
                                  <UserIcon size={14} />
                                </button>
                                {currentUser.id !== user.id && (
                                  <button 
                                    onClick={() => handleUserDelete(user.id)}
                                    className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                                    title="Revoke Access"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                              {currentUser.id === user.id && (
                                <span className="text-[8px] font-bold uppercase text-indigo-400 tracking-tighter opacity-50 px-2 italic">Active Session</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'analytics' && (
                <motion.div 
                  key="analytics-suite"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="p-6 bg-white border border-slate-200 rounded-sm">
                      <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 mb-6">User Acquisition Funnel</h3>
                      <div className="h-64 bg-slate-50 border border-dashed border-slate-200 rounded-sm flex items-center justify-center">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest italic font-mono">Advanced Visualization Pending Data Sync</p>
                      </div>
                    </div>
                    <div className="p-6 bg-white border border-slate-200 rounded-sm">
                      <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-800 mb-6">Regional Sales Density</h3>
                      <div className="h-64 bg-slate-50 border border-dashed border-slate-200 rounded-sm flex items-center justify-center">
                        <Activity size={32} className="text-slate-100 animate-pulse" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === 'promotions' && (
                <motion.div 
                  key="promotions-manager"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-amber-50 rounded-sm">
                        <Zap size={24} className="text-amber-500" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-800">Campaign Matrix</h3>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">Manage coupons and active promotions</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsAddingCoupon(true)}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-slate-900 transition-all flex items-center gap-2"
                    >
                      <Plus size={14} />
                      Initialize Protocol
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-sm overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Coupon Alpha Code</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Discount Vector</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Min. Threshold</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Expiry Protocol</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                          <th className="py-4 px-6 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Operations</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {coupons.map(coupon => (
                          <tr key={coupon.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="py-4 px-6">
                              <span className="font-mono text-xs font-black text-indigo-600 tracking-tighter uppercase">{coupon.code}</span>
                            </td>
                            <td className="py-4 px-6">
                              <span className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">
                                {coupon.discountType === 'percentage' ? `${coupon.discountValue}% Off` : `₹${coupon.discountValue} Off`}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <span className="text-[10px] font-mono text-slate-600">₹{coupon.minOrderAmount}</span>
                            </td>
                            <td className="py-4 px-6">
                              <span className={`text-[10px] font-mono uppercase ${coupon.expiryDate && new Date(coupon.expiryDate) < new Date() ? 'text-rose-500 font-bold' : 'text-slate-400'}`}>
                                {coupon.expiryDate ? new Date(coupon.expiryDate).toLocaleDateString() : 'Lifetime'}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-sm inline-block ${coupon.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                                {coupon.isActive ? 'Active' : 'Halted'}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-right">
                              <div className="flex justify-end gap-1">
                                <button 
                                  onClick={() => setEditingCoupon(coupon)}
                                  className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                                  title="Revise Logic"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button 
                                  onClick={() => handleDeleteCoupon(coupon.id)}
                                  className="p-2 text-slate-300 hover:text-rose-600 transition-colors"
                                  title="Terminate Protocol"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {coupons.length === 0 && (
                    <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-sm">
                      <Tag size={32} className="mx-auto mb-4 text-slate-200" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Campaign register is void. Initialize first protocol above.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Add Category Modal */}
      {isAddingCategory && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">New Taxonomy Node</h3>
              <button 
                onClick={() => setIsAddingCategory(false)}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Category Name</label>
                <input 
                  type="text" 
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                  placeholder="E.g., Peripheral Modules"
                  required
                />
              </div>
              <button 
                type="submit"
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors"
              >
                Initialize Node
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Bulk Category Modal */}
      {isBulkCategoryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Bulk Taxonomy Update</h3>
              <button 
                onClick={() => {
                  setIsBulkCategoryModalOpen(false);
                  setBulkCategoryId('');
                }}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">New Category Allocation</label>
                <select 
                  value={bulkCategoryId}
                  onChange={e => setBulkCategoryId(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                >
                  <option value="">Select Destination Cluster...</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <button 
                onClick={handleBulkCategoryUpdate}
                disabled={!bulkCategoryId}
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Reallocate Entities
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bulk Price Modal */}
      {isBulkPriceModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Bulk Price Adjustment</h3>
              <button 
                onClick={() => {
                  setIsBulkPriceModalOpen(false);
                  setBulkPriceValue('');
                }}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-8 space-y-4">
              <div className="flex gap-2 p-1 bg-slate-50 rounded-sm mb-4">
                <button 
                  onClick={() => setBulkPriceMode('fixed')}
                  className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${bulkPriceMode === 'fixed' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Fixed Price
                </button>
                <button 
                  onClick={() => setBulkPriceMode('percent')}
                  className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${bulkPriceMode === 'percent' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Percentage (%)
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">
                  {bulkPriceMode === 'fixed' ? 'New Unit Credit (Fixed)' : 'Adjustment Value (+ / - %)'}
                </label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={bulkPriceValue}
                    onChange={e => setBulkPriceValue(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder={bulkPriceMode === 'fixed' ? "0.00" : "E.g., 10 or -5"}
                  />
                  {bulkPriceMode === 'percent' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs">%</span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-100 rounded-sm">
                <p className="text-[9px] text-amber-600 font-bold uppercase leading-tight">
                  <AlertCircle size={10} className="inline mr-1 mb-0.5" />
                  Caution: This will overwrite pricing for {selectedProductIds.size} entities.
                </p>
              </div>

              <button 
                onClick={handleBulkPriceUpdate}
                disabled={bulkPriceValue === ''}
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Rebase Pricing
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {isBulkUploadModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Bulk System Ingestion</h3>
              <button 
                onClick={() => {
                  setIsBulkUploadModalOpen(false);
                  setBulkUploadData('');
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest flex justify-between">
                  <span>JSON Payload</span>
                  <span className="text-slate-300 font-normal text-[8px]">Array of entity objects</span>
                </label>
                <textarea 
                  value={bulkUploadData}
                  onChange={e => setBulkUploadData(e.target.value)}
                  className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-sm text-[10px] font-mono focus:outline-none focus:border-indigo-600 leading-relaxed resize-none"
                  placeholder='[ { "sku": "...", "name": "...", "price": 0, "stockLevel": 10, "categoryId": "..." } ]'
                />
              </div>

              <div className="p-4 bg-slate-900 rounded-sm">
                <h5 className="text-[8px] font-black uppercase tracking-[0.2em] text-indigo-400 mb-2">Ingestion Template</h5>
                <pre className="text-[7px] text-slate-400 font-mono overflow-x-auto">
{`{
  "sku": "UNIQUE_ID",
  "name": "ENTITY_NAME",
  "price": 199.99,
  "stockLevel": 50,
  "categoryId": "CAT_ID",
  "description": "...",
  "images": ["url1", "url2"]
}`}
                </pre>
              </div>

              <button 
                onClick={handleBulkUpload}
                disabled={!bulkUploadData.trim() || isBulkUploading}
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBulkUploading ? <Clock size={14} className="animate-spin" /> : <Upload size={14} />}
                {isBulkUploading ? 'Analyzing and Injecting...' : 'Initiate Ingestion'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* User Profile Modal */}
      <AnimatePresence>
        {isUserModalOpen && editingUserDetail && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-sm shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-600 text-white rounded-sm flex items-center justify-center font-bold text-lg">
                    {editingUserDetail.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">User Profile Management</h3>
                    <p className="text-[10px] text-slate-400 font-mono italic">{editingUserDetail.id}</p>
                  </div>
                </div>
                <button onClick={() => setIsUserModalOpen(false)} className="text-slate-400 hover:text-rose-600 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="p-8 grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] block mb-2">Subject Identity</label>
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[8px] font-bold uppercase text-slate-400">Full Name</label>
                        <input 
                          type="text"
                          value={editingUserDetail.name}
                          onChange={e => setEditingUserDetail({...editingUserDetail, name: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[8px] font-bold uppercase text-slate-400">Email Address</label>
                        <input 
                          type="email"
                          value={editingUserDetail.email}
                          onChange={e => setEditingUserDetail({...editingUserDetail, email: e.target.value})}
                          className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] block mb-2">Auth Tier (Role)</label>
                    <div className="relative">
                      <select 
                        value={editingUserDetail.role}
                        onChange={e => setEditingUserDetail({...editingUserDetail, role: e.target.value as UserRole})}
                        className="appearance-none w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs font-bold uppercase tracking-widest focus:outline-none focus:border-indigo-600"
                        disabled={currentUser.id === editingUserDetail.id}
                      >
                        {Object.values(UserRole).map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ChevronDown size={14} />
                      </div>
                    </div>
                    {currentUser.id === editingUserDetail.id && (
                      <p className="text-[8px] text-indigo-400 italic mt-1 font-bold">Self-role modification restricted</p>
                    )}
                  </div>

                  <div>
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] block mb-2">Account Status</label>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setEditingUserDetail({...editingUserDetail, status: 'Enabled'})}
                        className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-sm border transition-all ${
                          editingUserDetail.status === 'Enabled' 
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg' 
                            : 'bg-white text-slate-400 border-slate-200 hover:border-emerald-200 hover:text-emerald-600'
                        }`}
                        disabled={currentUser.id === editingUserDetail.id}
                      >
                        Enabled
                      </button>
                      <button 
                        onClick={() => setEditingUserDetail({...editingUserDetail, status: 'Disabled'})}
                        className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-sm border transition-all ${
                          editingUserDetail.status === 'Disabled' 
                            ? 'bg-rose-600 text-white border-rose-600 shadow-lg' 
                            : 'bg-white text-slate-400 border-slate-200 hover:border-rose-200 hover:text-rose-600'
                        }`}
                        disabled={currentUser.id === editingUserDetail.id}
                      >
                        Disabled
                      </button>
                    </div>
                    {currentUser.id === editingUserDetail.id && (
                      <p className="text-[8px] text-rose-400 italic mt-1 font-bold">Self-suspension restricted</p>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] block mb-2">Activity Telemetry</label>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[10px] p-2 border-b border-slate-100">
                        <span className="text-slate-400 font-mono">Join Date</span>
                        <span className="font-bold text-slate-700">{new Date(editingUserDetail.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] p-2 border-b border-slate-100">
                        <span className="text-slate-400 font-mono">Last Active</span>
                        <span className="font-bold text-slate-700">Recent</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] block mb-2">Cognitive Profile (Preferences)</label>
                    <div className="p-3 bg-slate-900 rounded-sm max-h-[200px] overflow-y-auto">
                      <pre className="text-[9px] text-indigo-300 font-mono leading-relaxed">
                        {JSON.stringify(editingUserDetail.preferences || {}, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <button 
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-600"
                >
                  Close Interface
                </button>
                <button 
                  onClick={() => handleUpdateFullUser(editingUserDetail.id, editingUserDetail)}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-slate-900 transition-all shadow-md"
                >
                  Synchronize Profile Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {isBulkDiscountModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Bulk Discount Campaign</h3>
              <button 
                onClick={() => {
                  setIsBulkDiscountModalOpen(false);
                  setBulkDiscountValue('');
                }}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-8 space-y-4">
              <div className="flex gap-2 p-1 bg-slate-50 rounded-sm mb-4">
                <button 
                  onClick={() => setBulkDiscountType('percentage')}
                  className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${bulkDiscountType === 'percentage' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Percentage (%)
                </button>
                <button 
                  onClick={() => setBulkDiscountType('fixed')}
                  className={`flex-1 py-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all ${bulkDiscountType === 'fixed' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Fixed Amount
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">
                  {bulkDiscountType === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount (₹)'}
                </label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={bulkDiscountValue}
                    onChange={e => setBulkDiscountValue(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                    placeholder={bulkDiscountType === 'percentage' ? "E.g. 20" : "E.g. 500"}
                  />
                  {bulkDiscountType === 'percentage' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs">%</span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-rose-50 border border-rose-100 rounded-sm">
                <p className="text-[9px] text-rose-600 font-bold uppercase leading-tight">
                  <AlertCircle size={10} className="inline mr-1 mb-0.5" />
                  Confirmation Required: This will modify pricing for {selectedProductIds.size} entities permanently.
                </p>
              </div>

              <button 
                onClick={handleBulkDiscountUpdate}
                disabled={bulkDiscountValue === ''}
                className="w-full h-12 bg-rose-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Authorize Bulk Discount
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Order Detail Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-2xl overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Logistic Manifest</h3>
                <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[9px] font-mono rounded-sm">#{viewingOrder.id.split('-')[0].toUpperCase()}</span>
              </div>
              <button 
                onClick={() => setViewingOrder(null)}
                className="text-slate-400 hover:text-rose-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-8 grid grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h4 className="text-[9px] font-bold uppercase text-slate-400 tracking-widest mb-2">Customer Profile</h4>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-sm">
                    <p className="text-xs font-bold text-slate-900 mb-1">{viewingOrder.userId}</p>
                    <p className="text-[10px] text-slate-500 font-mono tracking-tight">{viewingOrder.shippingAddress}</p>
                  </div>
                </div>
                <div>
                  <h4 className="text-[9px] font-bold uppercase text-slate-400 tracking-widest mb-2">Terminal Status</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(OrderStatus).map(status => {
                      const meta = STATUS_META[status];
                      const Icon = meta?.icon || AlertCircle;
                      const isActive = viewingOrder.status === status;
                      
                      // Using explicit classes for Tailwind as dynamic strings might not be picked up by linter/purge if not configured
                      const activeStyles: Record<string, string> = {
                        amber: 'bg-amber-600 text-white border-amber-600 shadow-md scale-105 z-10',
                        indigo: 'bg-indigo-600 text-white border-indigo-600 shadow-md scale-105 z-10',
                        blue: 'bg-blue-600 text-white border-blue-600 shadow-md scale-105 z-10',
                        emerald: 'bg-emerald-600 text-white border-emerald-600 shadow-md scale-105 z-10',
                        rose: 'bg-rose-600 text-white border-rose-600 shadow-md scale-105 z-10'
                      };

                      const hoverStyles: Record<string, string> = {
                        amber: 'hover:border-amber-400 hover:text-amber-600',
                        indigo: 'hover:border-indigo-400 hover:text-indigo-600',
                        blue: 'hover:border-blue-400 hover:text-blue-600',
                        emerald: 'hover:border-emerald-400 hover:text-emerald-600',
                        rose: 'hover:border-rose-400 hover:text-rose-600'
                      };

                      return (
                        <button
                          key={status}
                          onClick={() => handleUpdateOrderStatus(viewingOrder.id, status)}
                          className={`flex items-center gap-2 px-3 py-2 text-[9px] font-bold uppercase tracking-wider rounded-sm border transition-all ${
                            isActive 
                              ? activeStyles[meta.color] || 'bg-slate-900 text-white' 
                              : `bg-white text-slate-500 border-slate-200 ${hoverStyles[meta.color]}`
                          }`}
                        >
                          <Icon size={12} />
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <h4 className="text-[9px] font-bold uppercase text-slate-400 tracking-widest mb-2">Tracking Logistics</h4>
                  <div className="space-y-3 p-4 bg-slate-50 border border-slate-100 rounded-sm">
                    <div className="space-y-1">
                      <label className="text-[8px] font-bold uppercase text-slate-400">Carrier</label>
                      <input 
                        type="text"
                        placeholder="e.g. Nexus Express"
                        value={viewingOrder.trackingCarrier || ''}
                        onChange={(e) => setViewingOrder({...viewingOrder, trackingCarrier: e.target.value})}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-bold uppercase text-slate-400">Tracking Number</label>
                      <input 
                        type="text"
                        placeholder="NX-XXXX-XXXX"
                        value={viewingOrder.trackingNumber || ''}
                        onChange={(e) => setViewingOrder({...viewingOrder, trackingNumber: e.target.value})}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                      />
                    </div>
                    <div className="space-y-1 col-span-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[8px] font-bold uppercase text-slate-400">Tracking URL (Live Stream Link)</label>
                        {viewingOrder.trackingUrl && viewingOrder.trackingUrl.startsWith('http') && (
                          <a 
                            href={viewingOrder.trackingUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-[8px] font-bold text-indigo-600 uppercase hover:underline flex items-center gap-1"
                          >
                            <ExternalLink size={8} /> Verify Link
                          </a>
                        )}
                      </div>
                      <input 
                        type="text"
                        placeholder="https://nexus-logistic.tracking/tx/..."
                        value={viewingOrder.trackingUrl || ''}
                        onChange={(e) => setViewingOrder({...viewingOrder, trackingUrl: e.target.value})}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 font-mono"
                      />
                    </div>
                    <button 
                      onClick={async () => {
                        if (!viewingOrder.trackingNumber || !viewingOrder.trackingCarrier) {
                          toast.error('Tracking Number and Carrier are required to ship');
                          return;
                        }
                        try {
                          // Update tracking info
                          const trackingRes = await fetch(`/api/admin/orders/${viewingOrder.id}/tracking`, {
                            method: 'PUT',
                            headers: { 
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({ 
                              trackingNumber: viewingOrder.trackingNumber, 
                              trackingCarrier: viewingOrder.trackingCarrier,
                              trackingUrl: viewingOrder.trackingUrl
                            })
                          });

                          if (trackingRes.ok) {
                            // If not already shipped or delivered, mark as shipped
                            if (viewingOrder.status !== OrderStatus.Shipped && viewingOrder.status !== OrderStatus.Delivered) {
                              await handleUpdateOrderStatus(viewingOrder.id, OrderStatus.Shipped, true);
                            }
                            
                            toast.success('Tracking deployed & Order Marked Shipped');
                            setOrders(orders.map(o => o.id === viewingOrder.id ? { 
                              ...o, 
                              status: (o.status !== OrderStatus.Shipped && o.status !== OrderStatus.Delivered) ? OrderStatus.Shipped : o.status,
                              trackingNumber: viewingOrder.trackingNumber, 
                              trackingCarrier: viewingOrder.trackingCarrier,
                              trackingUrl: viewingOrder.trackingUrl
                            } : o));
                            setViewingOrder(null);
                          } else {
                            toast.error('Failed to sync tracking manifest');
                          }
                        } catch (err) {
                          console.error(err);
                          toast.error('Sync failed due to network error');
                        }
                      }}
                      className="w-full py-3 bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-slate-900 transition-all rounded-sm flex items-center justify-center gap-2 col-span-2 shadow-lg group"
                    >
                      <Truck size={14} className="group-hover:translate-x-1 transition-transform" />
                      Deploy Tracking & Mark Shipped
                    </button>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-sm p-4 flex flex-col h-full">
                <div className="mb-6">
                  <h4 className="text-[9px] font-bold uppercase text-slate-400 tracking-widest mb-3">Communication Interface</h4>
                  <button 
                    onClick={async () => {
                      try {
                        const res = await fetch(`/api/admin/orders/${viewingOrder.id}/notify`, {
                          method: 'POST',
                          headers: { 'Authorization': `Bearer ${token}` }
                        });
                        if (res.ok) {
                          toast.success('Confirmation Dispatched (Email/SMS)');
                        }
                      } catch (err) {
                        toast.error('Protocol Error');
                      }
                    }}
                    className="w-full py-2 bg-white border border-indigo-100 text-indigo-600 text-[9px] font-bold uppercase tracking-widest rounded-sm hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Mail size={12} /> <Smartphone size={12} /> Resend Booking Credentials
                  </button>
                </div>

                <h4 className="text-[9px] font-bold uppercase text-slate-400 tracking-widest mb-4">Financial Summation</h4>
                 <div className="flex-1 space-y-3">
                    <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                        <span>Base Allocation</span>
                        <span>₹{(viewingOrder.totalAmount * 0.9).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase border-b border-slate-200 pb-3">
                        <span>Tax & Logistics</span>
                        <span>₹{(viewingOrder.totalAmount * 0.1).toFixed(2)}</span>
                    </div>
                </div>
                <div className="mt-4 pt-4 border-t-2 border-dashed border-slate-200 flex justify-between items-end">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Total Contract</span>
                    <span className="text-2xl font-mono font-bold text-slate-900">₹{viewingOrder.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Add Product Modal Overlay */}
      {isAddingProduct && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Register New Entity</h3>
              <button 
                onClick={() => setIsAddingProduct(false)}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="p-8 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">SKU Identity</label>
                  <input 
                    type="text" 
                    value={newProduct.sku}
                    onChange={e => {
                      setNewProduct({...newProduct, sku: e.target.value});
                    }}
                    onBlur={() => markTouched('sku')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.sku ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                    placeholder="E.g., ENT-990"
                  />
                  {formErrors.sku && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.sku}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Entity Name</label>
                  <input 
                    type="text" 
                    value={newProduct.name}
                    onChange={e => {
                      setNewProduct({...newProduct, name: e.target.value});
                    }}
                    onBlur={() => markTouched('name')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.name ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600`}
                    placeholder="Neural Node"
                  />
                  {formErrors.name && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.name}</p>}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Category Allocation</label>
                <select 
                  value={newProduct.categoryId}
                  onChange={e => {
                    setNewProduct({...newProduct, categoryId: e.target.value});
                  }}
                  onBlur={() => markTouched('categoryId')}
                  className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.categoryId ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600`}
                >
                  <option value="">Select Category Allocation</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {formErrors.categoryId && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.categoryId}</p>}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Description</label>
                  <button
                    type="button"
                    onClick={() => handleSuggestDescription(false)}
                    disabled={isGeneratingDescription}
                    className="group relative flex items-center gap-1.5 px-2 py-1 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-100 rounded-sm transition-all shadow-sm disabled:opacity-50"
                  >
                    <div className="flex items-center gap-1">
                      {isGeneratingDescription ? <Clock size={10} className="animate-spin" /> : <Sparkles size={10} className="text-amber-500 group-hover:text-white" />}
                      <span className="text-[8px] font-bold uppercase tracking-[0.15em]">Nexus AI Synthesis</span>
                    </div>
                  </button>
                </div>
                <div className="relative">
                  <textarea 
                    value={newProduct.description}
                    onChange={e => {
                      setNewProduct({...newProduct, description: e.target.value});
                    }}
                    onBlur={() => markTouched('description')}
                    disabled={isGeneratingDescription}
                    className={`w-full p-3 bg-slate-50 border ${formErrors.description ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 min-h-[100px] transition-all ${isGeneratingDescription ? 'opacity-50 blur-[1px]' : ''}`}
                    placeholder="Enter detailed marketing metrics..."
                  />
                  {isGeneratingDescription && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/40 pointer-events-none">
                      <div className="flex flex-col items-center gap-2">
                        <Sparkles size={16} className="text-indigo-600 animate-pulse" />
                        <span className="text-[8px] font-bold text-indigo-900 uppercase tracking-widest animate-pulse">Neural Thread Processing...</span>
                      </div>
                    </div>
                  )}
                </div>
                {formErrors.description && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Unit Credit</label>
                  <input 
                    type="number" 
                    value={newProduct.price}
                    onChange={e => {
                      setNewProduct({...newProduct, price: parseFloat(e.target.value)});
                    }}
                    onBlur={() => markTouched('price')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.price ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                  />
                  {formErrors.price && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.price}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Stock Level</label>
                  <input 
                    type="number" 
                    value={newProduct.stockLevel}
                    onChange={e => {
                      setNewProduct({...newProduct, stockLevel: parseInt(e.target.value)});
                    }}
                    onBlur={() => markTouched('stockLevel')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.stockLevel ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                  />
                  {formErrors.stockLevel && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.stockLevel}</p>}
                </div>
              </div>

              <MultiImageUpload 
                images={newProduct.images}
                onChange={(imgs) => {
                  setNewProduct({...newProduct, images: imgs});
                  markTouched('images');
                }}
                error={formErrors.images}
              />

              <div className="space-y-3">
                <div className="flex justify-between items-center bg-slate-50 p-2 border-l-2 border-indigo-500">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">System Attributes (Metadata)</label>
                  <span className="text-[8px] text-slate-300 italic uppercase">Dynamic Expansion Ready</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
                    <RecursiveAttributeEditor 
                        attributes={newProduct.attributes}
                        onChange={(attrs) => setNewProduct({ ...newProduct, attributes: attrs })}
                    />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <VariationManager 
                  variations={newProduct.variations}
                  onChange={(vars) => setNewProduct({ ...newProduct, variations: vars })}
                />
              </div>

              <button 
                type="submit"
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors"
              >
                Commit Changes to Database
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Product Modal Overlay */}
      {editingProduct && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Edit Component Structure</h3>
              <button 
                onClick={() => setEditingProduct(null)}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleUpdateProduct} className="p-8 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">SKU Identity</label>
                  <input 
                    type="text" 
                    value={editingProduct.sku}
                    onChange={e => {
                      setEditingProduct({...editingProduct, sku: e.target.value});
                    }}
                    onBlur={() => markTouched('sku')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.sku ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                  />
                  {formErrors.sku && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.sku}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Entity Name</label>
                  <input 
                    type="text" 
                    value={editingProduct.name}
                    onChange={e => {
                      setEditingProduct({...editingProduct, name: e.target.value});
                    }}
                    onBlur={() => markTouched('name')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.name ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600`}
                  />
                  {formErrors.name && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.name}</p>}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Category Allocation</label>
                <select 
                  value={editingProduct.categoryId}
                  onChange={e => {
                    setEditingProduct({...editingProduct, categoryId: e.target.value});
                  }}
                  onBlur={() => markTouched('categoryId')}
                  className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.categoryId ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600`}
                >
                  <option value="">Select Category Allocation</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {formErrors.categoryId && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.categoryId}</p>}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Description</label>
                  <button
                    type="button"
                    onClick={() => handleSuggestDescription(true)}
                    disabled={isGeneratingDescription}
                    className="group relative flex items-center gap-1.5 px-2 py-1 bg-indigo-50 hover:bg-slate-900 text-indigo-600 hover:text-white border border-indigo-100 rounded-sm transition-all shadow-sm disabled:opacity-50"
                  >
                    <div className="flex items-center gap-1">
                      {isGeneratingDescription ? <Clock size={10} className="animate-spin" /> : <Sparkles size={10} className="text-amber-500 group-hover:text-white" />}
                      <span className="text-[8px] font-bold uppercase tracking-[0.15em]">Nexus AI Refinement</span>
                    </div>
                  </button>
                </div>
                <div className="relative">
                  <textarea 
                    value={editingProduct.description}
                    onChange={e => {
                      setEditingProduct({...editingProduct, description: e.target.value});
                    }}
                    onBlur={() => markTouched('description')}
                    disabled={isGeneratingDescription}
                    className={`w-full p-3 bg-slate-50 border ${formErrors.description ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 min-h-[100px] transition-all ${isGeneratingDescription ? 'opacity-50 blur-[1px]' : ''}`}
                  />
                  {isGeneratingDescription && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/40 pointer-events-none">
                      <div className="flex flex-col items-center gap-2">
                        <Sparkles size={16} className="text-indigo-600 animate-pulse" />
                        <span className="text-[8px] font-bold text-indigo-900 uppercase tracking-widest animate-pulse">Analyzing Product DNA...</span>
                      </div>
                    </div>
                  )}
                </div>
                {formErrors.description && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Unit Credit</label>
                  <input 
                    type="number" 
                    value={editingProduct.price}
                    onChange={e => {
                      setEditingProduct({...editingProduct, price: parseFloat(e.target.value)});
                    }}
                    onBlur={() => markTouched('price')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.price ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                  />
                  {formErrors.price && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.price}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Stock Level</label>
                  <input 
                    type="number" 
                    value={editingProduct.stockLevel}
                    onChange={e => {
                      setEditingProduct({...editingProduct, stockLevel: parseInt(e.target.value)});
                    }}
                    onBlur={() => markTouched('stockLevel')}
                    className={`w-full h-10 px-3 bg-slate-50 border ${formErrors.stockLevel ? 'border-rose-500' : 'border-slate-200'} rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono`}
                  />
                  {formErrors.stockLevel && <p className="text-[8px] text-rose-500 font-bold uppercase tracking-tighter">{formErrors.stockLevel}</p>}
                </div>
              </div>

              <MultiImageUpload 
                images={editingProduct.images}
                onChange={(imgs) => {
                  setEditingProduct({...editingProduct, images: imgs});
                  markTouched('images');
                }}
                error={formErrors.images}
              />

              <div className="space-y-3">
                <div className="flex justify-between items-center bg-slate-50 p-2 border-l-2 border-indigo-500">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">System Attributes (Metadata)</label>
                  <span className="text-[8px] text-slate-300 italic uppercase">Context Injection Enabled</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
                    <RecursiveAttributeEditor 
                        attributes={editingProduct.attributes}
                        onChange={(attrs) => setEditingProduct({ ...editingProduct, attributes: attrs })}
                    />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <VariationManager 
                  variations={editingProduct.variations || []}
                  onChange={(vars) => setEditingProduct({ ...editingProduct, variations: vars })}
                />
              </div>

              <button 
                type="submit"
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors"
              >
                Apply Revisions to Global State
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Initialize Coupon Modal */}
      {isAddingCoupon && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Initialize Coupon Protocol</h3>
              <button 
                onClick={() => setIsAddingCoupon(false)}
                className="text-slate-400 hover:text-rose-600"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCoupon} className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Campaign Code</label>
                <input 
                  type="text" 
                  value={newCoupon.code}
                  onChange={e => setNewCoupon({...newCoupon, code: e.target.value.toUpperCase()})}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono font-bold"
                  placeholder="E.g., NEXUS2026"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Logic Type</label>
                  <select 
                    value={newCoupon.discountType}
                    onChange={e => setNewCoupon({...newCoupon, discountType: e.target.value as 'percentage' | 'fixed'})}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Value</label>
                  <input 
                    type="number" 
                    value={newCoupon.discountValue}
                    onChange={e => setNewCoupon({...newCoupon, discountValue: Number(e.target.value)})}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Min Transaction (₹)</label>
                <input 
                  type="number" 
                  value={newCoupon.minOrderAmount}
                  onChange={e => setNewCoupon({...newCoupon, minOrderAmount: Number(e.target.value)})}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Expiry Date</label>
                <input 
                  type="date" 
                  value={newCoupon.expiryDate}
                  onChange={e => setNewCoupon({...newCoupon, expiryDate: e.target.value})}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-sm">
                <span className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Activate Immediately</span>
                <button 
                  type="button"
                  onClick={() => setNewCoupon({...newCoupon, isActive: !newCoupon.isActive})}
                  className={`w-10 h-5 rounded-full transition-all relative ${newCoupon.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${newCoupon.isActive ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
              <button 
                type="submit"
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors"
              >
                Synchronize Matrix
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Coupon Modal */}
      {editingCoupon && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Revise Campaign Protocol</h3>
              <button 
                onClick={() => setEditingCoupon(null)}
                className="text-slate-400 hover:text-rose-600"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateCoupon} className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Campaign Code</label>
                <input 
                  type="text" 
                  value={editingCoupon.code}
                  onChange={e => setEditingCoupon({...editingCoupon, code: e.target.value.toUpperCase()})}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono font-bold"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Logic Type</label>
                  <select 
                    value={editingCoupon.discountType}
                    onChange={e => setEditingCoupon({...editingCoupon, discountType: e.target.value as 'percentage' | 'fixed'})}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Value</label>
                  <input 
                    type="number" 
                    value={editingCoupon.discountValue}
                    onChange={e => setEditingCoupon({...editingCoupon, discountValue: Number(e.target.value)})}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Min Transaction (₹)</label>
                <input 
                  type="number" 
                  value={editingCoupon.minOrderAmount}
                  onChange={e => setEditingCoupon({...editingCoupon, minOrderAmount: Number(e.target.value)})}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-indigo-600 font-mono"
                  required
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-sm">
                <span className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Active Protocol</span>
                <button 
                  type="button"
                  onClick={() => setEditingCoupon({...editingCoupon, isActive: !editingCoupon.isActive})}
                  className={`w-10 h-5 rounded-full transition-all relative ${editingCoupon.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${editingCoupon.isActive ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
              <button 
                type="submit"
                className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors"
              >
                Apply Revisions
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Review Rejection Modal */}
      {rejectingReview && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-sm shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="h-14 bg-slate-50 border-b border-slate-200 flex items-center justify-between px-6">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-600 text-rose-600">Reject Review Protocol</h3>
              <button 
                onClick={() => setRejectingReview(null)}
                className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-rose-600"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Reason for Rejection</label>
                <textarea 
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  className="w-full h-24 p-3 bg-slate-50 border border-slate-200 rounded-sm text-xs focus:outline-none focus:border-rose-600 resize-none"
                  placeholder="Mandatory rejection justification..."
                  required
                />
              </div>
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-sm">
                <p className="text-[9px] text-rose-600 font-bold uppercase leading-tight">
                  <AlertCircle size={10} className="inline mr-1 mb-0.5" />
                  This action will notify the user and purge the review from the public storefront.
                </p>
              </div>
              <button 
                onClick={() => handleReviewAction(rejectingReview.id, 'rejected', rejectionReason)}
                disabled={!rejectionReason.trim()}
                className="w-full h-12 bg-rose-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Authorize Rejection
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Floating AI Assistant */}
      <div className="fixed bottom-8 right-8 z-[2000]">
        <AnimatePresence>
          {isAiAssistantOpen && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="mb-4 w-80 bg-white border border-slate-200 rounded-sm shadow-2xl overflow-hidden flex flex-col h-[400px]"
            >
              <div className="h-12 bg-slate-900 flex items-center justify-between px-4">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                  <Sparkles size={12} /> Nexus AI Copilot
                </span>
                <button onClick={() => setIsAiAssistantOpen(false)} className="text-slate-500 hover:text-white">
                  <X size={14} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {aiAssistantMessages.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-2">System Ready</p>
                    <p className="text-[9px] text-slate-300 italic">"How can I assist with your logistics architecture today?"</p>
                  </div>
                )}
                {aiAssistantMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-3 rounded-sm text-[10px] leading-relaxed ${msg.role === 'user' ? 'bg-indigo-600 text-white font-bold' : 'bg-white border border-slate-200 text-slate-700'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isAssistantThinking && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 p-3 rounded-sm">
                      <div className="flex gap-1">
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <form onSubmit={handleAssistantSubmit} className="p-3 border-t border-slate-100 flex gap-2">
                <input 
                  type="text"
                  value={aiAssistantQuery}
                  onChange={e => setAiAssistantQuery(e.target.value)}
                  placeholder="Query system..."
                  className="flex-1 h-8 bg-slate-50 border border-slate-200 rounded-sm px-3 text-[10px] focus:outline-none focus:border-indigo-600"
                />
                <button type="submit" className="w-8 h-8 bg-slate-900 text-indigo-400 flex items-center justify-center rounded-sm hover:bg-indigo-600 hover:text-white transition-colors">
                  <ArrowRight size={14} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        <button 
          onClick={() => setIsAiAssistantOpen(!isAiAssistantOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-95 ${isAiAssistantOpen ? 'bg-slate-900 text-indigo-400 rotate-90' : 'bg-indigo-600 text-white'}`}
        >
          {isAiAssistantOpen ? <X size={24} /> : <MessageSquare size={24} />}
        </button>
      </div>
    </div>
  );
}
