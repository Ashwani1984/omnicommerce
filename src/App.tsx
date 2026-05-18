/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Package, User, LogOut, ChevronRight, Star, 
  ShoppingBag, CreditCard, ChevronLeft, Heart, Search, Filter,
  Truck, MessageSquare, Clock, X, MapPin, Plus, Trash2, Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io, Socket } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';
import { CartProvider, useCart } from './context/CartContext';
import { Product, UserRole } from './domain/entities';
import { AdminDashboard } from './components/AdminDashboard';
import { Auth } from './components/Auth';
import { MockPaymentGateway } from './components/MockPaymentGateway';
import { AISupportChat } from './components/AISupportChat';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadScript = (src: string) => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
}

interface ReviewSectionProps {
  productId: string;
  onReviewAdded: () => void;
  currentUser: UserProfile;
  token: string;
}

function ReviewSection({ productId, onReviewAdded, currentUser, token }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const fetchReviews = () => {
    fetch(`/api/products/${productId}/reviews`)
      .then(res => res.json())
      .then(setReviews);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.comment.trim()) return;
    
    setIsSubmitting(true);
    try {
      await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newReview)
      });
      setNewReview({ rating: 5, comment: '' });
      fetchReviews();
      onReviewAdded();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Analysis & Reviews</h4>
        <span className="text-[10px] font-mono text-slate-300">{reviews.length} Verified Logs</span>
      </div>

      <div className="space-y-4">
        {reviews.map((review, idx) => (
          <div key={idx} className="p-4 bg-slate-50 border border-slate-100 rounded-sm">
            <div className="flex justify-between items-start mb-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-900 uppercase tracking-tighter">{review.userName}</span>
                <div className="flex gap-0.5 mt-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={8} className={i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} />
                  ))}
                </div>
              </div>
              <span className="text-[9px] font-mono text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</span>
            </div>
            <p className="text-[10px] text-slate-600 leading-relaxed italic">"{review.comment}"</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmitReview} className="p-6 bg-indigo-50/30 border border-indigo-100 rounded-sm space-y-4">
        <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Submit Observation</p>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(star => (
            <button 
              key={star}
              type="button"
              onClick={() => setNewReview(prev => ({ ...prev, rating: star }))}
              className={`p-1 rounded-sm transition-all ${newReview.rating >= star ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`}
            >
              <Star size={16} />
            </button>
          ))}
        </div>
        <textarea 
          value={newReview.comment}
          onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
          placeholder="Detailed performance log..."
          className="w-full h-24 p-3 bg-white border border-indigo-100 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600 resize-none"
        />
        <button 
          disabled={isSubmitting}
          className="w-full py-2.5 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-colors disabled:opacity-50"
        >
          {isSubmitting ? 'Syncing...' : 'Publish Review'}
        </button>
      </form>
    </div>
  );
}

function AttributeDisplay({ attributes }: { attributes: Record<string, any> }) {
  if (!attributes || Object.keys(attributes).length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      {Object.entries(attributes).map(([key, val]) => {
        const isObject = val !== null && typeof val === 'object' && !Array.isArray(val) && !val.__isSelect;
        const isSelect = val !== null && typeof val === 'object' && val.__isSelect;

        if (isObject) {
            return (
                <div key={key} className="col-span-2 p-4 bg-slate-50 border border-slate-100 rounded-sm">
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">{key} Configuration</p>
                    <AttributeDisplay attributes={val} />
                </div>
            );
        }

        const displayValue = isSelect ? val.value : String(val);

        return (
          <div key={key} className="p-3 bg-white border border-slate-100 rounded-sm shadow-sm group">
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 group-hover:text-indigo-600 transition-colors">{key}</p>
            <p className="text-[10px] font-mono font-bold text-slate-900 truncate">
                {typeof val === 'boolean' ? (val ? 'ACTIVE (TRUE)' : 'INACTIVE (FALSE)') : displayValue}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function SupportChat({ token, currentUser }: { token: string, currentUser: UserProfile }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { role: 'assistant', content: `Hello ${currentUser.name}, I am the Nexus Support Unit. How can I assist you with your artifacts today?` }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    
    const userMsg = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          message: input,
          history: messages.slice(-5) 
        })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
    } catch (err) {
      toast.error('AI Link unstable');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[300]">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="mb-4 w-80 h-96 bg-white border border-slate-200 rounded-sm shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="h-12 bg-slate-900 flex items-center justify-between px-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-white">Support Cluster AI</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white">
                <X size={14} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 font-sans text-slate-800">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-sm text-[10px] leading-relaxed shadow-sm ${
                    m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="p-3 bg-white border border-slate-200 rounded-sm shadow-sm">
                    <Clock size={12} className="animate-spin text-slate-400" />
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 bg-white border-t border-slate-200 flex gap-2">
              <input 
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Type query..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-[10px] focus:outline-none focus:border-indigo-600"
              />
              <button onClick={handleSend} className="p-2 bg-indigo-600 text-white rounded-sm hover:bg-slate-900 transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-slate-900 text-white rounded-sm shadow-xl flex items-center justify-center hover:bg-indigo-600 transition-all active:scale-95 group"
      >
        <MessageSquare size={20} className="group-hover:scale-110 transition-transform" />
      </button>
    </div>
  );
}

function ProductDetail({ product, onClose, addToCart, currentUser, token }: { 
  product: Product; 
  onClose: () => void; 
  addToCart: (id: string, qty: number) => void;
  currentUser: UserProfile;
  token: string;
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
        onClick={onClose} 
      />
      <motion.div 
        layoutId={`product-${product.id}`}
        className="relative w-full max-w-5xl bg-white rounded-sm shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-white/80 rounded-full z-10 hover:bg-indigo-600 hover:text-white transition-colors">
          <X size={20} />
        </button>

        {/* Gallery Section */}
        <div className="md:w-1/2 bg-slate-100 flex flex-col">
          <div className="flex-1 relative bg-white border-b border-slate-100 overflow-hidden">
            <img 
              src={product.images[activeImageIdx]} 
              className="w-full h-full object-contain mix-blend-multiply" 
              alt={product.name} 
            />
          </div>
          <div className="h-24 p-4 flex gap-2 overflow-x-auto bg-slate-50 border-t border-slate-100">
            {product.images.map((img, idx) => (
              <button 
                key={idx} 
                onClick={() => setActiveImageIdx(idx)}
                className={`w-16 h-16 shrink-0 border-2 rounded-sm overflow-hidden transition-all ${activeImageIdx === idx ? 'border-indigo-600' : 'border-slate-200 opacity-60 hover:opacity-100'}`}
              >
                <img src={img} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info & Reviews Section */}
        <div className="md:w-1/2 flex flex-col bg-white overflow-y-auto">
          <div className="p-8 space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-slate-900 text-white text-[8px] font-bold uppercase tracking-widest rounded-sm">Enterprise Tier</span>
                <span className="text-[9px] font-mono text-slate-400">ID: {product.id}</span>
              </div>
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900 uppercase">{product.name}</h3>
              <div className="flex items-center gap-4 mt-4">
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={12} className={i < Math.round(product.averageRating || 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} />
                  ))}
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{product.reviewCount || 0} Consumer Reports</span>
              </div>
            </div>

            <div className="flex items-baseline gap-4 py-6 border-y border-slate-100">
              <span className="text-3xl font-mono font-bold text-indigo-600">₹{product.price}</span>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">MSRP Authorized (INR)</span>
                <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${product.stockLevel < 5 ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {product.stockLevel < 5 ? 'Low Stock Warning' : 'In Stock'}: {product.stockLevel} Units
                </span>
              </div>
            </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Configuration Details</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {product.description}
                </p>
                <div className="space-y-4">
                  <AttributeDisplay attributes={product.attributes} />
                </div>
              </div>

            <div className="pt-4 flex gap-4 sticky bottom-0 bg-white/80 backdrop-blur-sm pb-8">
              <button 
                onClick={() => {
                  addToCart(product.id, 1);
                  onClose();
                }}
                className="flex-1 h-12 bg-slate-900 text-white rounded-sm text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-indigo-600 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingBag size={14} /> Commit to Inventory
              </button>
            </div>

            <ReviewSection 
              productId={product.id} 
              currentUser={currentUser}
              token={token}
              onReviewAdded={() => {
                // Ideally refresh product stats too
              }}
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Storefront({ currentUser, token, onLogout }: { currentUser: UserProfile, token: string, onLogout: () => void }) {
  const { items, addToCart, clearCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'shop' | 'orders' | 'profile' | 'admin'>('shop');
  const [profile, setProfile] = useState<any>(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false
  });

  const fetchAddresses = async () => {
    try {
      const res = await fetch('/api/addresses', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAddresses(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'profile') {
      fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(setProfile);
      
      fetchAddresses();
    }
  }, [activeTab, token]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newAddress)
      });
      if (res.ok) {
        toast.success('Address Added to Registry');
        setIsAddingAddress(false);
        setNewAddress({
          fullName: '',
          street: '',
          city: '',
          state: '',
          postalCode: '',
          country: 'India',
          isDefault: false
        });
        fetchAddresses();
      }
    } catch (err) {
      toast.error('Sync error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Purge this location from registry?')) return;
    try {
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Address Purged');
        fetchAddresses();
      }
    } catch (err) {
      toast.error('Sync error');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      const res = await fetch(`/api/addresses/${id}/default`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ type: 'Shipping' })
      });
      if (res.ok) {
        toast.success('Primary Location Authenticated');
        fetchAddresses();
      }
    } catch (err) {
      toast.error('Sync error');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(profile)
      });
      if (res.ok) {
        toast.success('Core Identity Updated', {
          style: { background: '#1e293b', color: '#fff', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }
        });
      }
    } finally {
      setIsUpdatingProfile(false);
    }
  };
  const [checkoutStatus, setCheckoutStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  const [isMockPaymentOpen, setIsMockPaymentOpen] = useState(false);
  const [mockPaymentData, setMockPaymentData] = useState<{ amount: number, orderId: string } | null>(null);

  const [orders, setOrders] = useState<any[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('product:stock_update', (data: { productId: string, stockLevel: number }) => {
      setProducts(prevProducts => prevProducts.map(p => 
        p.id === data.productId ? { ...p, stockLevel: data.stockLevel } : p
      ));
      
      if (selectedProduct && selectedProduct.id === data.productId) {
        setSelectedProduct(prev => prev ? { ...prev, stockLevel: data.stockLevel } : null);
      }
    });

    newSocket.on('admin:low_stock_notification', (data: { productId: string, name: string, stockLevel: number }) => {
      if (currentUser.role === UserRole.Admin) {
        toast.error(`Critical Stock Alert: ${data.name} is low on inventory (${data.stockLevel} units remaining)`, {
          duration: 6000,
          position: 'top-right',
          icon: '⚠️',
          style: {
            background: '#1e293b',
            color: '#fff',
            fontSize: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontWeight: 'bold',
            border: '1px solid #e11d48'
          }
        });
      }
    });

    return () => {
      newSocket.close();
    };
  }, [currentUser.role, selectedProduct?.id]);

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchUserOrders();
    }
  }, [activeTab]);

  const fetchUserOrders = () => {
    fetch('/api/orders', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(setOrders);
  };

  const fetchProducts = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.append('name', searchQuery);
    if (selectedCategory) params.append('categoryId', selectedCategory);
    if (priceRange[0] > 0) params.append('minPrice', priceRange[0].toString());
    if (priceRange[1] < 2000) params.append('maxPrice', priceRange[1].toString());

    fetch(`/api/products?${params.toString()}`)
      .then(res => res.json())
      .then(data => setProducts(data));
  };

  const fetchCategories = () => {
    fetch('/api/categories').then(res => res.json()).then(setCategories);
  };

  const fetchWishlist = () => {
    fetch('/api/wishlist', {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(res => res.json()).then(ids => setWishlist(new Set(ids)));
  };

  useEffect(() => {
    fetchCategories();
    fetchWishlist();
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, priceRange]);

  const toggleWishlist = async (productId: string) => {
    const isWished = wishlist.has(productId);
    const method = isWished ? 'DELETE' : 'POST';
    
    await fetch(`/api/wishlist/${productId}`, {
      method,
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const newWishlist = new Set(wishlist);
    if (isWished) newWishlist.delete(productId);
    else newWishlist.add(productId);
    setWishlist(newWishlist);
  };

  const finalizeOrder = async () => {
    try {
      const storeRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          items: items.map(i => ({ productId: i.productId, quantity: i.quantity })),
          shippingAddress: '123 Tech Park, Bangalore, KA, India'
        }),
      });
      
      const storeData = await storeRes.json();
      if (storeData.orderId) {
        setCheckoutStatus('success');
        clearCart();
        toast.success(`Order Confirmed! Expected delivery: ${storeData.deliveryTimeframe || '3-5 business days'}. Confirmation email sent.`, {
          duration: 6000,
          position: 'bottom-center',
          icon: '✅',
          style: {
            background: '#1e293b',
            color: '#fff',
            fontSize: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontWeight: 'bold',
            border: '1px solid #10b981'
          }
        });
        setTimeout(() => {
          setCheckoutStatus(null);
          setIsCartOpen(false);
        }, 3000);
      }
    } catch (err) {
      console.error(err);
      toast.error('Sync failed. Please contact admin.');
    }
  };

  const handleCheckout = async () => {
    const total = items.reduce((acc, item) => acc + (products.find(p => p.id === item.productId)?.price || 0) * item.quantity, 0);
    if (total <= 0) return;

    setCheckoutStatus('processing');
    
    try {
      // 1. Create Razorpay Order
      const orderRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: total, currency: 'INR' })
      });
      
      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData.error || 'Failed to create payment order');

      // 1.2 Handle Demo Mode
      if (orderData.demoMode) {
        setMockPaymentData({ amount: orderData.amount / 100, orderId: orderData.id });
        setIsMockPaymentOpen(true);
        setCheckoutStatus(null);
        return;
      }

      // 1.5. Fetch payment config
      const configRes = await fetch('/api/payments/config');
      const configData = await configRes.json();

      // 2. Load Razorpay Script
      const resLoad = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
      if (!resLoad) {
        alert('Razorpay SDK failed to load. Are you online?');
        setCheckoutStatus('error');
        return;
      }

      // 3. Initialize Razorpay Checkout
      const options = {
        key: configData.keyId, 
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'OmniCommerce India',
        description: 'Transaction for Enterprise Artifacts',
        image: 'https://cdn.razorpay.com/logos/7K3s6iqhkndnaH_medium.png',
        order_id: orderData.id,
        handler: async function (response: any) {
          // 4. Verify Payment on Server
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            await finalizeOrder();
          } else {
            alert('Payment verification failed.');
            setCheckoutStatus('error');
          }
        },
        prefill: {
          name: currentUser.name,
          email: 'customer@example.com',
          contact: '9999999999'
        },
        notes: {
          address: 'Corporate Headquarters'
        },
        theme: {
          color: '#4f46e5'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        console.error(response.error);
        setCheckoutStatus('error');
      });
      rzp.open();

    } catch (err) {
      console.error(err);
      setCheckoutStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col overflow-hidden">
      {/* Navigation */}
      <nav className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <div className="w-8 h-8 bg-indigo-600 rounded-sm flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-white rotate-45"></div>
          </div>
          <div className="h-8 w-px bg-slate-200"></div>
          <h1 className="text-sm font-semibold tracking-tight uppercase text-slate-500">OmniCommerce Enterprise v1.0</h1>
          <div className="hidden md:flex gap-6 items-center text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <button 
              onClick={() => setActiveTab('shop')}
              className={`py-5 transition-all ${activeTab === 'shop' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-600'}`}
            >
              Collection
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              className={`py-5 transition-all ${activeTab === 'orders' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-600'}`}
            >
              Order Tracking
            </button>
            <button 
              onClick={() => setActiveTab('profile')}
              className={`py-5 transition-all ${activeTab === 'profile' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-600'}`}
            >
              Account Registry
            </button>
            {currentUser.role === UserRole.Admin && (
              <button 
                onClick={() => setActiveTab('admin')}
                className={`py-5 transition-all ${activeTab === 'admin' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-600'}`}
              >
                Architecture
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-[9px] font-bold uppercase hidden sm:block">
            Verified {currentUser.role}
          </div>
          <button 
            onClick={() => setIsCartOpen(true)}
            className="p-2 hover:bg-slate-100 rounded-sm relative text-slate-400 hover:text-indigo-600 transition-colors"
          >
            <ShoppingBag size={18} />
            {items.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center rounded-sm">
                {items.length}
              </span>
            )}
          </button>
          <button 
            onClick={onLogout}
            title="Secure Logout"
            className="w-8 h-8 bg-slate-200 rounded-sm flex items-center justify-center text-slate-500 hover:bg-rose-100 hover:text-rose-600 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-white">
        <header className="h-12 border-b border-slate-100 flex items-center justify-between px-6 shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span className="hover:text-indigo-600 cursor-pointer">Catalog</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900 font-bold">
              {activeTab === 'shop' ? 'Premium Entities' : activeTab === 'orders' ? 'Transaction History' : 'Infrastructure Config'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-[9px] font-bold text-indigo-600">
              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse"></div> REAL-TIME MONITORING
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-6 py-12">
          <AnimatePresence mode="wait">
            {activeTab === 'shop' ? (
            <motion.div 
              key="shop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Amazon Style Hero/Search Bar */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-4">
                <div className="lg:col-span-3">
                  <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Featured Entities</h2>
                  <p className="text-sm text-slate-500 mt-2">Discover curated enterprise-grade artifacts.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-11 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-sm text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-indigo-600 focus:bg-white transition-all"
                    />
                  </div>
                  <button 
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className={`h-11 border rounded-sm text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors ${isFilterOpen ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    <Filter size={14} /> {isFilterOpen ? 'Hide' : 'Show'} Filters
                  </button>
                </div>
              </div>

              {/* Advanced Filter Panel */}
              <AnimatePresence>
                {isFilterOpen && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mb-8"
                  >
                    <div className="p-6 bg-slate-50 border border-slate-200 rounded-sm grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-3">Category Cluster</label>
                        <select 
                          value={selectedCategory} 
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="w-full h-10 px-3 bg-white border border-slate-200 rounded-sm text-xs font-medium focus:outline-none focus:border-indigo-600"
                        >
                          <option value="">All Categories</option>
                          {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-3">Price Spectrum (${priceRange[0]} - ${priceRange[1]})</label>
                        <input 
                          type="range" 
                          min="0" 
                          max="2000" 
                          step="50"
                          value={priceRange[1]}
                          onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                      <div className="flex items-end">
                        <button 
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory('');
                            setPriceRange([0, 2000]);
                          }}
                          className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-rose-500 hover:text-rose-600 transition-colors"
                        >
                          Reset Configuration
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {products.length === 0 ? (
                  <div className="lg:col-span-3 py-24 text-center border-2 border-dashed border-slate-100 rounded-sm">
                    <Package className="mx-auto text-slate-200 mb-4" size={48} />
                    <p className="text-xs uppercase font-bold tracking-widest text-slate-400">No entities match your search parameters</p>
                  </div>
                ) : (
                  products.map(product => (
                    <motion.div 
                      key={product.id}
                      layoutId={`product-${product.id}`}
                      className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow flex flex-col group relative"
                    >
                      <div className="aspect-video relative overflow-hidden bg-slate-100 border-b border-slate-200">
                        <img 
                          src={product.images[0]} 
                          alt={product.name}
                          onClick={() => setSelectedProduct(product)}
                          className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500 cursor-pointer"
                        />
                        <button 
                          onClick={() => toggleWishlist(product.id)}
                          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition-all ${wishlist.has(product.id) ? 'bg-rose-500 border-rose-600 text-white shadow-lg' : 'bg-white/80 border-slate-200 text-slate-400 hover:text-rose-500'}`}
                        >
                          <Heart size={14} fill={wishlist.has(product.id) ? "white" : "none"} />
                        </button>
                        <div className="absolute bottom-3 left-3 px-2 py-1 bg-white/90 backdrop-blur-sm border border-slate-200 rounded text-[9px] font-bold uppercase tracking-widest text-slate-600 font-mono">
                          {product.averageRating ? product.averageRating.toFixed(1) : 'NEW'} ★
                        </div>
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-1">
                          <h3 onClick={() => setSelectedProduct(product)} className="text-xs font-bold uppercase tracking-tight text-slate-900 cursor-pointer hover:text-indigo-600 transition-colors">{product.name}</h3>
                          <div className="flex flex-col items-end">
                            <span className="font-mono text-xs font-bold text-indigo-600">₹{product.price}</span>
                            <span className={`text-[8px] font-bold uppercase tracking-widest mt-1 ${product.stockLevel < 5 ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`}>
                              Stock: {product.stockLevel}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-0.5 mb-3">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              size={10} 
                              className={i < Math.round(product.averageRating || 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} 
                            />
                          ))}
                          <span className="text-[9px] font-bold text-slate-400 ml-1">({product.reviewCount || 0})</span>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-2 mb-6 leading-relaxed flex-1">
                          {product.description}
                        </p>
                        <button 
                          onClick={() => addToCart(product.id, 1)}
                          className="w-full py-2.5 bg-slate-900 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-indigo-600 transition-colors flex items-center justify-center gap-2"
                        >
                          Add to Inventory
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          ) : activeTab === 'orders' ? (
            <motion.div 
              key="orders"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              <div className="border-l-4 border-indigo-600 pl-6 mb-12">
                <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-indigo-600 mb-2">Protocol: Tracking</p>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Your Transmissions</h2>
                <p className="text-sm text-slate-500 mt-2">Active and archived logistics data for your account.</p>
              </div>

              {orders.length === 0 ? (
                <div className="border border-slate-200 rounded-lg p-20 bg-slate-50 flex flex-col items-center justify-center text-center shadow-inner">
                  <Package size={40} className="text-slate-300 mb-6" />
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">No Transactions Found</h3>
                  <p className="text-xs text-slate-400 italic">Database record for current UserID is empty.</p>
                </div>
              ) : (
                orders.map(order => (
                  <div key={order.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white hover:border-indigo-200 transition-colors shadow-sm">
                    <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-4">
                      <div className="flex gap-8">
                        <div>
                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Order Placed</p>
                          <p className="text-[10px] font-bold text-slate-600">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Credited</p>
                          <p className="text-[10px] font-bold text-indigo-600 font-mono">₹{order.totalAmount}</p>
                        </div>
                        <div>
                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Ship To</p>
                          <p className="text-[10px] font-bold text-slate-600 cursor-help border-b border-dotted border-slate-300">{order.shippingAddress.split(',')[0]}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Sequence # {order.id.slice(0,8)}</p>
                        <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                          order.status === 'Delivered' ? 'bg-green-100 text-green-700' : 
                          order.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          <div className={`w-1 h-1 rounded-full ${
                             order.status === 'Delivered' ? 'bg-green-700' : 
                             order.status === 'Pending' ? 'bg-amber-700 animate-pulse' : 'bg-blue-700 animate-pulse'
                          }`}></div>
                          {order.status}
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 space-y-4">
                      {order.items?.map((item: any, i: number) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-slate-100 rounded-sm border border-slate-200 overflow-hidden">
                              {item.productImages ? (
                                <img src={JSON.parse(item.productImages)[0]} className="w-full h-full object-cover" />
                              ) : (
                                <Package size={14} className="m-auto text-slate-400 mt-3 ml-3" />
                              )}
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-900 uppercase tracking-tight">{item.productName}</p>
                              <p className="text-[9px] text-slate-400">Qty: {item.quantity} × ₹{item.unitPrice}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => {
                              setSelectedProduct({ id: item.productId } as any);
                              // We need to fetch full product details though
                            }}
                            className="px-3 py-1 bg-white border border-slate-200 text-[9px] font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all"
                          >
                            Product Data
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Tracking Info Section */}
                    {(order.trackingNumber || order.trackingCarrier) && (
                      <div className="px-6 py-4 bg-indigo-50/50 border-t border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-white rounded-sm border border-indigo-100 text-indigo-600 shadow-sm">
                             <Truck size={14} />
                          </div>
                          <div>
                            <p className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">En Route via {order.trackingCarrier || 'Logistic Partner'}</p>
                            <p className="text-[10px] font-mono font-bold text-slate-900">{order.trackingNumber}</p>
                          </div>
                        </div>
                        {order.trackingUrl ? (
                          <a 
                            href={order.trackingUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-slate-900 text-white text-[9px] font-bold uppercase tracking-widest rounded-sm hover:bg-indigo-600 transition-colors flex items-center gap-2 shadow-sm"
                          >
                            Protocol Trace
                          </a>
                        ) : (
                          <button className="px-4 py-2 bg-slate-100 text-slate-400 text-[9px] font-bold uppercase tracking-widest rounded-sm cursor-not-allowed">
                            Protocol Trace
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </motion.div>
          ) : activeTab === 'profile' ? (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="max-w-4xl mx-auto"
              >
                <div className="border-l-4 border-indigo-600 pl-6 mb-12">
                  <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-indigo-600 mb-2">Subject: Account Registry</p>
                  <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Core Identity Protocol</h2>
                  <p className="text-sm text-slate-500 mt-2">Manage your authentication credentials and behavioral preferences.</p>
                </div>

                {profile ? (
                  <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 md:grid-cols-2 gap-12 bg-white p-12 border border-slate-200 rounded-lg shadow-sm">
                    <div className="space-y-8">
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Public Alias</label>
                        <input 
                          type="text" 
                          value={profile.name}
                          onChange={e => setProfile({...profile, name: e.target.value})}
                          className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs font-bold focus:outline-none focus:border-indigo-600 transition-colors uppercase"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Secure Communication (Email)</label>
                        <input 
                          type="email" 
                          value={profile.email}
                          disabled
                          className="w-full h-12 px-4 bg-slate-100 border border-slate-200 rounded-sm text-xs font-mono text-slate-400 cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Telecom Interface (Phone)</label>
                        <input 
                          type="text" 
                          value={profile.phone || ''}
                          placeholder="+91-0000000000"
                          onChange={e => setProfile({...profile, phone: e.target.value})}
                          className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs font-mono focus:outline-none focus:border-indigo-600 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-8">
                       <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Linguistic Logic</label>
                        <select 
                          value={profile.language || 'English'}
                          onChange={e => setProfile({...profile, language: e.target.value})}
                          className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-sm text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-indigo-600 appearance-none shadow-sm"
                        >
                          <option>English</option>
                          <option>Hindi</option>
                          <option>Spanish</option>
                          <option>German</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Monetary Units</label>
                        <select 
                          value={profile.currency || 'INR'}
                          onChange={e => setProfile({...profile, currency: e.target.value})}
                          className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-sm text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-indigo-600 appearance-none shadow-sm"
                        >
                          <option>INR</option>
                          <option>USD</option>
                          <option>EUR</option>
                          <option>GBP</option>
                        </select>
                      </div>

                      <div className="pt-4">
                        <button 
                          type="submit"
                          disabled={isUpdatingProfile}
                          className="w-full h-14 bg-indigo-600 text-white rounded-sm text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-slate-900 transition-all flex items-center justify-center gap-2 group shadow-lg"
                        >
                          {isUpdatingProfile ? 'Syncing...' : (
                            <>
                              <Clock size={14} className="group-hover:rotate-45 transition-transform" />
                              Patch Identity Registry
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="py-24 text-center">
                    <Clock className="animate-spin m-auto text-indigo-400" size={32} />
                  </div>
                )}

                <div className="mt-12 p-8 border border-dashed border-slate-200 rounded-lg flex items-center justify-between gap-8 bg-slate-50 shadow-inner">
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-900 mb-1">MFA Authentication Protocol</h4>
                    <p className="text-[10px] text-slate-400 italic">Advanced encryption layers for higher-tier security clearance.</p>
                  </div>
                  <button className="px-6 py-2 bg-white border border-slate-200 text-slate-300 text-[9px] font-bold uppercase tracking-widest rounded-sm cursor-not-allowed">
                    Configure Shield
                  </button>
                </div>

                <div className="mt-12 space-y-6">
                  <div className="flex justify-between items-center bg-slate-900 p-6 rounded-t-lg">
                    <div className="flex items-center gap-3">
                      <MapPin className="text-indigo-400" size={18} />
                      <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">Logistics Deployment Points</h3>
                    </div>
                    <button 
                      onClick={() => setIsAddingAddress(!isAddingAddress)}
                      className="px-4 py-1.5 bg-indigo-600 text-white text-[9px] font-bold uppercase tracking-widest rounded-sm hover:bg-white hover:text-indigo-600 transition-all flex items-center gap-2"
                    >
                      {isAddingAddress ? <X size={12} /> : <Plus size={12} />}
                      {isAddingAddress ? 'Cancel' : 'Register New Location'}
                    </button>
                  </div>

                  {isAddingAddress && (
                    <motion.form 
                      initial={{ opacity: 0, y: -10 }} 
                      animate={{ opacity: 1, y: 0 }}
                      onSubmit={handleAddAddress} 
                      className="bg-white p-8 border-x border-b border-slate-200 rounded-b-lg grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      <div className="md:col-span-2 space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Full Subject Name</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.fullName}
                          onChange={e => setNewAddress({...newAddress, fullName: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Street Interface</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.street}
                          onChange={e => setNewAddress({...newAddress, street: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Sector (City)</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.city}
                          onChange={e => setNewAddress({...newAddress, city: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Regional Zone (State)</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.state}
                          onChange={e => setNewAddress({...newAddress, state: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Postal ID (Code)</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.postalCode}
                          onChange={e => setNewAddress({...newAddress, postalCode: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs font-mono focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400 tracking-widest">Country Designation</label>
                        <input 
                          type="text" 
                          required
                          value={newAddress.country}
                          onChange={e => setNewAddress({...newAddress, country: e.target.value})}
                          className="w-full h-11 px-4 bg-slate-50 border border-slate-100 rounded-sm text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="md:col-span-2 flex items-center gap-3">
                        <input 
                          type="checkbox" 
                          id="setDefault"
                          checked={newAddress.isDefault}
                          onChange={e => setNewAddress({...newAddress, isDefault: e.target.checked})}
                          className="w-4 h-4 accent-indigo-600"
                        />
                        <label htmlFor="setDefault" className="text-[9px] font-bold uppercase text-slate-500 cursor-pointer">Synchronize as primary logistics point</label>
                      </div>
                      <div className="md:col-span-2 pt-4">
                        <button 
                          type="submit"
                          className="w-full py-3 bg-slate-900 text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-indigo-600 transition-all flex items-center justify-center gap-2"
                        >
                          <Plus size={14} /> Commit Location to Memory
                        </button>
                      </div>
                    </motion.form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.length === 0 ? (
                      <div className="md:col-span-2 py-12 bg-slate-50 border border-slate-100 rounded-lg text-center flex flex-col items-center gap-2">
                        <Home className="text-slate-200" size={32} />
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Default location set to system core</p>
                        <p className="text-[9px] text-slate-300 italic">No custom deployment points registered.</p>
                      </div>
                    ) : (
                      addresses.map(addr => (
                        <div key={addr.id} className={`p-6 border rounded-lg transition-all relative group ${addr.isDefault ? 'bg-indigo-50/50 border-indigo-200 ring-1 ring-indigo-200' : 'bg-white border-slate-200 hover:border-indigo-100'}`}>
                          {addr.isDefault && (
                            <div className="absolute top-0 right-0 px-2 py-0.5 bg-indigo-600 text-white text-[8px] font-bold uppercase tracking-tighter rounded-bl-sm rounded-tr-lg">
                              Primary Node
                            </div>
                          )}
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-2">
                              <Home size={12} className={addr.isDefault ? 'text-indigo-600' : 'text-slate-400'} />
                              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-900">{addr.fullName}</span>
                            </div>
                            {!addr.isDefault && (
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => handleSetDefaultAddress(addr.id)}
                                  className="text-[9px] font-bold uppercase text-indigo-400 hover:text-indigo-600"
                                >
                                  Elevate
                                </button>
                                <button 
                                  onClick={() => handleDeleteAddress(addr.id)}
                                  className="text-slate-300 hover:text-rose-600"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] text-slate-600 font-medium">{addr.street}</p>
                            <p className="text-[10px] text-slate-500 uppercase tracking-tight">{addr.city}, {addr.state} - {addr.postalCode}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-[9px]">{addr.country}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
            <motion.div 
              key="admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AdminDashboard currentUser={currentUser} token={token} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AISupportChat token={token} />
    </main>

    <MockPaymentGateway 
      isOpen={isMockPaymentOpen}
      onClose={() => {
        setIsMockPaymentOpen(false);
        setCheckoutStatus(null);
      }}
      amount={mockPaymentData?.amount || 0}
      orderId={mockPaymentData?.orderId || ''}
      onSuccess={async (paymentId) => {
        setIsMockPaymentOpen(false);
        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: mockPaymentData?.orderId,
            razorpay_payment_id: paymentId,
            razorpay_signature: 'demo_signature_123',
            demoMode: true
          })
        });
        const verifyData = await verifyRes.json();
        if (verifyData.success) {
          await finalizeOrder();
        } else {
          setCheckoutStatus('error');
        }
      }}
      onFailure={(error) => {
        setIsMockPaymentOpen(false);
        setCheckoutStatus('error');
        toast.error(error);
      }}
    />

    {/* Product Detail Modal */}
    <AnimatePresence>
      {selectedProduct && (
        <ProductDetail 
          product={selectedProduct} 
          onClose={() => setSelectedProduct(null)} 
          addToCart={addToCart}
          currentUser={currentUser}
          token={token}
        />
      )}
    </AnimatePresence>

    {/* Technical Footer */}
    <footer className="h-10 border-t border-slate-200 bg-white flex items-center justify-between px-6 shrink-0 text-[9px] font-mono text-slate-400">
      <div className="flex gap-6 items-center">
        <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></div> ENGINE: ACTIVE</span>
        <span>LATENCY: 14ms</span>
        <span className="hidden sm:inline">QUERIES/SEC: 1,242</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div> SQL SERVER 2022 CONNECTED
      </div>
    </footer>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
              onClick={() => setIsCartOpen(false)}
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white z-[101] shadow-2xl flex flex-col border-l border-slate-200"
            >
              <div className="h-16 border-b border-slate-200 flex items-center justify-between px-8 bg-slate-50">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Inventory Queue</h3>
                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-200 rounded-sm">
                  <ChevronRight size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300">
                    <ShoppingBag size={48} className="mb-4 opacity-20" />
                    <p className="uppercase tracking-widest text-[10px] font-bold">Queue Empty</p>
                  </div>
                ) : (
                  items.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    return (
                      <div key={item.productId} className="flex gap-4 p-4 border border-slate-100 rounded-lg hover:border-indigo-100 transition-colors bg-white">
                        <img src={product?.images[0]} className="w-16 h-16 object-cover rounded-sm border border-slate-200 bg-slate-50" />
                        <div className="flex-1">
                          <div className="flex justify-between items-start">
                            <h4 className="text-[11px] font-bold uppercase tracking-tight text-slate-900">{product?.name}</h4>
                            <span className="text-[10px] font-mono font-bold text-indigo-600">₹{product?.price}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">Allocation: {item.quantity}</p>
                          <button className="text-[9px] text-red-400 font-bold uppercase tracking-widest mt-2 hover:text-red-600">Remove</button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="p-8 border-t border-slate-200 bg-slate-50">
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <p className="text-[9px] uppercase font-bold tracking-widest text-slate-400 mb-1 font-mono">Invoice Subtotal</p>
                    <p className="text-xs text-slate-500 italic">Net 30 terms applicable</p>
                  </div>
                  <p className="text-2xl font-mono font-bold text-slate-900">₹{items.reduce((acc, item) => acc + (products.find(p => p.id === item.productId)?.price || 0) * item.quantity, 0).toFixed(2)}</p>
                </div>
                <button 
                  onClick={handleCheckout}
                  disabled={items.length === 0 || checkoutStatus === 'processing'}
                  className="w-full bg-indigo-600 text-white h-12 rounded-sm font-bold uppercase tracking-[0.2em] text-[11px] hover:bg-slate-900 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                  {checkoutStatus === 'processing' ? 'Encrypting...' : checkoutStatus === 'success' ? 'TRANSACTION SECURED' : (
                    <>
                      <CreditCard size={14} className="group-hover:rotate-12 transition-transform" />
                      Commit Transaction
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('nexus_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Token invalid');
      })
      .then(user => {
        setCurrentUser(user);
        setLoading(false);
      })
      .catch(() => {
        localStorage.removeItem('nexus_token');
        setToken(null);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [token]);

  const handleLoginSuccess = (user: UserProfile, token: string) => {
    localStorage.setItem('nexus_token', token);
    setToken(token);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('nexus_token');
    setToken(null);
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-indigo-500 font-mono text-[10px]">
        <div className="w-12 h-12 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="uppercase tracking-[0.2em]">Authenticating Nexus Link...</p>
      </div>
    );
  }

  return (
    <CartProvider>
      <Toaster />
      {currentUser && token ? (
        <>
          <Storefront currentUser={currentUser} token={token} onLogout={handleLogout} />
          <SupportChat currentUser={currentUser} token={token} />
        </>
      ) : (
        <Auth onSuccess={handleLoginSuccess} />
      )}
    </CartProvider>
  );
}
