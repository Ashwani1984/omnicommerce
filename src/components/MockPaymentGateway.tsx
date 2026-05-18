import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, CreditCard, Lock, ArrowRight, X, AlertCircle, CheckCircle2 } from 'lucide-react';

interface MockPaymentGatewayProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  orderId: string;
  onSuccess: (paymentId: string) => void;
  onFailure: (error: string) => void;
}

export function MockPaymentGateway({ isOpen, onClose, amount, orderId, onSuccess, onFailure }: MockPaymentGatewayProps) {
  const [step, setStep] = useState<'details' | 'processing' | 'otp' | 'success' | 'failure'>('details');
  const [cardNumber, setCardNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('details');
      setCardNumber('');
      setIsProcessing(false);
    }
  }, [isOpen]);

  const handlePay = () => {
    setIsProcessing(true);
    setStep('processing');
    setTimeout(() => {
      setStep('otp');
      setIsProcessing(false);
    }, 2000);
  };

  const handleVerifyOtp = (success: boolean) => {
    setIsProcessing(true);
    setTimeout(() => {
      if (success) {
        setStep('success');
        setTimeout(() => {
          onSuccess('pay_mock_' + Math.random().toString(36).substring(7));
        }, 2000);
      } else {
        setStep('failure');
        setTimeout(() => {
          onFailure('Payment declined by bank');
        }, 2000);
      }
      setIsProcessing(false);
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
        onClick={() => step !== 'processing' && onClose()}
      />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200"
      >
        {/* Header */}
        <div className="bg-indigo-600 p-6 text-white">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <div className="bg-white p-1.5 rounded-lg shadow-sm">
                <ShieldCheck className="text-indigo-600" size={20} />
              </div>
              <span className="font-bold tracking-tight text-sm uppercase">Secure Gateway</span>
            </div>
            <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>
          <div>
            <p className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-1">Transaction Amount</p>
            <h2 className="text-3xl font-mono font-bold">₹{amount.toFixed(2)}</h2>
          </div>
        </div>

        <div className="p-8">
          <AnimatePresence mode="wait">
            {step === 'details' && (
              <motion.div 
                key="details"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-lg flex gap-3 text-amber-700">
                  <AlertCircle size={18} className="shrink-0" />
                  <p className="text-[11px] leading-relaxed">
                    <span className="font-bold">Sandbox Environment:</span> This is a demonstration gateway. No actual funds will be transferred.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Card Number</label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                      <input 
                        type="text"
                        placeholder="4242 4242 4242 4242"
                        className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expiry</label>
                      <input 
                        type="text"
                        placeholder="MM/YY"
                        className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CVV</label>
                      <div className="relative">
                        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                        <input 
                          type="password"
                          placeholder="***"
                          className="w-full h-12 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-600 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handlePay}
                  className="w-full h-14 bg-indigo-600 text-white rounded-lg font-bold uppercase tracking-[0.2em] text-xs hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 group"
                >
                  Authorize Payment
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            )}

            {step === 'processing' && (
              <motion.div 
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Processing Transaction</h3>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-bold">Verifying with secure node...</p>
                </div>
              </motion.div>
            )}

            {step === 'otp' && (
              <motion.div 
                key="otp"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h3 className="text-lg font-bold text-slate-800">Bank Verification</h3>
                  <p className="text-[11px] text-slate-500 mt-1">Please enter the 6-digit code sent to your terminal.</p>
                </div>

                <div className="flex justify-center gap-2">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="w-10 h-12 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center font-mono font-bold text-indigo-600">
                      {i === 0 ? '4' : i === 1 ? '7' : ''}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => handleVerifyOtp(true)}
                    className="h-12 bg-emerald-500 text-white rounded-lg font-bold uppercase tracking-widest text-[10px] hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-200"
                  >
                    Simulate Success
                  </button>
                  <button 
                    onClick={() => handleVerifyOtp(false)}
                    className="h-12 bg-rose-500 text-white rounded-lg font-bold uppercase tracking-widest text-[10px] hover:bg-rose-600 transition-all shadow-lg shadow-rose-200"
                  >
                    Simulate Failure
                  </button>
                </div>
                <p className="text-center text-[10px] font-bold text-slate-300 uppercase tracking-widest">Awaiting Remote Response...</p>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div 
                key="success"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                  <CheckCircle2 size={48} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Payment Successful</h3>
                  <p className="text-xs text-slate-400 mt-2 font-mono uppercase tracking-widest">TXN: {Math.random().toString(36).substring(7).toUpperCase()}</p>
                </div>
                <div className="w-full h-1 bg-emerald-500 rounded-full animate-pulse"></div>
              </motion.div>
            )}

            {step === 'failure' && (
              <motion.div 
                key="failure"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6"
              >
                <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center">
                  <AlertCircle size={48} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Authorization Failed</h3>
                  <p className="text-xs text-slate-400 mt-2 font-bold uppercase tracking-widest leading-relaxed">Invalid response code from bank terminal.</p>
                </div>
                <button 
                  onClick={() => setStep('details')}
                  className="px-6 py-2 border border-rose-200 text-rose-600 rounded-lg font-bold uppercase tracking-widest text-[10px] hover:bg-rose-50"
                >
                  Try Different Card
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="bg-slate-50 p-6 border-t border-slate-100 flex items-center justify-center gap-6">
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png" className="h-4 opacity-30 grayscale" />
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/1280px-Mastercard-logo.svg.png" className="h-6 opacity-30 grayscale" />
          <div className="h-6 w-px bg-slate-200"></div>
          <div className="flex items-center gap-1.5 opacity-30">
            <Lock size={12} className="text-slate-400" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">256-Bit SSL</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
