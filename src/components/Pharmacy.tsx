import React, { useState } from 'react';
import { ShoppingBag, Search, FileText, CheckCircle, Truck, Trash2, ShieldAlert, Sparkles, Plus, Minus, ArrowRight, Upload } from 'lucide-react';
import { api } from '../api.ts';

interface PharmacyProps {
  user: any;
  onNavigate: (view: string) => void;
  language?: string;
}

export default function Pharmacy({ user, onNavigate }: PharmacyProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<any[]>([]);
  const [uploadedPrescription, setUploadedPrescription] = useState<string | null>(null);
  const [ocrMedications, setOcrMedications] = useState<any[]>([]);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [orderStep, setOrderStep] = useState<'browse' | 'cart' | 'tracking'>('browse');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'razorpay'>('stripe');
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);

  const categories = ['All', 'Pain Relief', 'Antibiotics', 'Wellness', 'Chronic Care', 'First Aid'];

  const medicines = [
    { id: 'm1', name: 'Paracetamol', dosage: '500mg', category: 'Pain Relief', price: 6.99, requiresPrescription: false, description: 'Rapid relief for body ache, fevers, and mild headaches.', image: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&q=80&w=150' },
    { id: 'm2', name: 'Amoxicillin', dosage: '500mg', category: 'Antibiotics', price: 14.50, requiresPrescription: true, description: 'Broad-spectrum antibiotic for bacterial infection treatments.', image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=150' },
    { id: 'm3', name: 'Atorvastatin', dosage: '10mg', category: 'Chronic Care', price: 22.00, requiresPrescription: true, description: 'Statins designed to reduce lipids, cholesterol, and cardiovascular risk.', image: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&q=80&w=150' },
    { id: 'm4', name: 'Multivitamin Complex', dosage: '1 Tab', category: 'Wellness', price: 11.20, requiresPrescription: false, description: 'Daily source of vitamins A, B, C, D, and Zinc minerals for immune defense.', image: 'https://images.unsplash.com/photo-1616671276441-2f2c277b8bf4?auto=format&fit=crop&q=80&w=150' },
    { id: 'm5', name: 'Ibuprofen', dosage: '400mg', category: 'Pain Relief', price: 7.50, requiresPrescription: false, description: 'Anti-inflammatory formulation targeting arthritis, dental soreness, or cramps.', image: 'https://images.unsplash.com/photo-1550572017-edd951b55104?auto=format&fit=crop&q=80&w=150' },
    { id: 'm6', name: 'Sterile Gauze Pads', dosage: '10 Pack', category: 'First Aid', price: 4.80, requiresPrescription: false, description: 'Hypoallergenic woven bandages for emergency minor wound shielding.', image: 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&q=80&w=150' }
  ];

  const filteredMedicines = medicines.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || m.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddToCart = (med: any) => {
    const existing = cart.find(item => item.id === med.id);
    if (existing) {
      setCart(cart.map(item => item.id === med.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { ...med, quantity: 1 }]);
    }
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const nextQty = item.quantity + delta;
        return { ...item, quantity: Math.max(1, nextQty) };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handlePrescriptionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    setOcrMedications([]);
    
    // Simulate File Base64 Conversion
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setUploadedPrescription(base64);
      try {
        const res = await api.prescriptionOcr(base64);
        setOcrMedications(res.medications);
        // Automatically add OCR prescription items to cart
        res.medications.forEach((ocrMed: any) => {
          // Find matching or create placeholder medicine
          const matched = medicines.find(m => m.name.toLowerCase().includes(ocrMed.name.toLowerCase())) || {
            id: 'm-ocr-' + Math.random().toString(36).substring(2, 7),
            name: ocrMed.name,
            dosage: ocrMed.dosage || 'Prescribed',
            category: 'Antibiotics',
            price: 12.99,
            requiresPrescription: true,
            description: `Extracted via PrescribeFlow AI Scan: (${ocrMed.frequency})`
          };
          handleAddToCart(matched);
        });
      } catch (err) {
        console.error('OCR Extraction failed:', err);
      } finally {
        setOcrLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCheckout = () => {
    if (!address.trim()) {
      alert('Please specify your home shipping coordinates/address.');
      return;
    }
    const totalAmount = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const mockOrder = {
      orderId: 'rx-order-' + Math.random().toString(36).substring(2, 11),
      items: [...cart],
      total: Number(totalAmount.toFixed(2)),
      shippingAddress: address,
      paymentStatus: 'Paid via ' + paymentMethod.toUpperCase(),
      trackingStatus: 'Processing with Lab Partner',
      eta: '35 - 50 Minutes'
    };
    setPlacedOrder(mockOrder);
    setCart([]);
    setOrderStep('tracking');
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const requiresRxApproval = cart.some(item => item.requiresPrescription);

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Title Frame */}
        <div className="bg-gradient-to-r from-emerald-800 to-emerald-950 rounded-2xl p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-emerald-500 shadow-md">
          <div className="space-y-1">
            <h1 className="text-2xl font-black flex items-center space-x-2">
              <ShoppingBag className="h-6 w-6 text-emerald-300" />
              <span>PrescribeFlow Online Pharmacy Gateway</span>
            </h1>
            <p className="text-xs text-emerald-100">Genuine Medicines • AI Prescription validation scanning • Fast Doorstep Logistics</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setOrderStep('browse')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${orderStep === 'browse' ? 'bg-white text-emerald-900 shadow-sm' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            >
              Browse Catalog
            </button>
            <button
              onClick={() => setOrderStep('cart')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all relative ${orderStep === 'cart' ? 'bg-white text-emerald-900 shadow-sm' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            >
              <span>View Cart</span>
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-black">
                  {cart.length}
                </span>
              )}
            </button>
            {placedOrder && (
              <button
                onClick={() => setOrderStep('tracking')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${orderStep === 'tracking' ? 'bg-white text-emerald-900 shadow-sm' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              >
                Track Shipment
              </button>
            )}
          </div>
        </div>

        {/* Outer view brancher */}
        {orderStep === 'browse' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Filter & Search */}
            <div className="lg:col-span-3 space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider">Search Catalog</h3>
                <div className="relative text-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Paracetamol, vitamins..."
                    className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <h3 className="text-xs uppercase font-black text-gray-400 tracking-wider">Drug Categories</h3>
                <div className="flex flex-col gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-left text-xs px-3 py-2 rounded-lg font-bold transition-all ${selectedCategory === cat ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:bg-slate-50'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Prescription OCR Box */}
              <div className="bg-white p-5 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/20 text-center space-y-4">
                <div className="h-10 w-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600 mx-auto">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-gray-900">Upload Doctor Prescription</h4>
                  <p className="text-[10px] text-gray-500">Scan scripts and automatically extract ingredients with AI.</p>
                </div>
                <label className="inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors shadow-xs">
                  <span>Browse & Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePrescriptionUpload}
                    className="hidden"
                  />
                </label>

                {ocrLoading && (
                  <div className="text-[10px] text-emerald-700 font-medium animate-pulse">
                    Parsing handwritten digital prescriptions...
                  </div>
                )}
                {ocrMedications.length > 0 && (
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100 text-left text-[10px] text-gray-600 space-y-1">
                    <span className="font-bold text-gray-800 uppercase text-[9px] block">Extracted items:</span>
                    {ocrMedications.map((m, idx) => (
                      <p key={idx}>✓ {m.name} ({m.dosage}) - Added to Cart</p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Main Listings */}
            <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredMedicines.map((med) => (
                <div key={med.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between h-full relative group hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-100 relative">
                      <img src={med.image} alt={med.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      {med.requiresPrescription && (
                        <span className="absolute top-2 right-2 bg-amber-500 text-white text-[9px] uppercase font-black px-2 py-0.5 rounded shadow-sm">
                          Prescription Needed
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-emerald-600 uppercase">{med.category}</span>
                      <h4 className="font-extrabold text-gray-900 text-sm leading-tight">{med.name} • <span className="text-gray-500 font-semibold">{med.dosage}</span></h4>
                      <p className="text-[11px] text-gray-500 leading-normal">{med.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-4 text-xs">
                    <span className="font-black text-gray-900 text-sm">${med.price.toFixed(2)}</span>
                    <button
                      onClick={() => handleAddToCart(med)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer flex items-center space-x-1"
                    >
                      <span>Add to Cart</span>
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Cart checkout steps */}
        {orderStep === 'cart' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-6 max-w-3xl mx-auto">
            <h2 className="text-lg font-black text-gray-900 border-b pb-3 flex items-center space-x-2">
              <ShoppingBag className="h-5 w-5 text-emerald-650" />
              <span>Checkout Cart & Prescription approvals</span>
            </h2>

            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-3 text-xs text-gray-500">
                <p>Your pharmacy checkout cart is empty.</p>
                <button onClick={() => setOrderStep('browse')} className="text-emerald-650 underline font-extrabold cursor-pointer">
                  Shop Healthcare medicines now
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-xs p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex-1">
                        <p className="font-extrabold text-gray-900">{item.name} ({item.dosage})</p>
                        <p className="text-[10px] text-emerald-600 font-semibold">{item.category}</p>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1.5">
                          <button onClick={() => updateCartQty(item.id, -1)} className="p-1 hover:bg-slate-200 border rounded cursor-pointer"><Minus className="h-3 w-3 text-gray-600" /></button>
                          <span className="font-extrabold text-gray-900 w-4 text-center">{item.quantity}</span>
                          <button onClick={() => updateCartQty(item.id, 1)} className="p-1 hover:bg-slate-200 border rounded cursor-pointer"><Plus className="h-3 w-3 text-gray-600" /></button>
                        </div>
                        <span className="font-bold text-gray-800 w-16 text-right">${(item.price * item.quantity).toFixed(2)}</span>
                        <button onClick={() => handleRemoveFromCart(item.id)} className="p-1 text-gray-400 hover:text-red-650 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>

                {requiresRxApproval && (
                  <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start space-x-3 leading-normal">
                    <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-extrabold">Prescriptive Approvals Required</p>
                      <p className="text-[11px] text-amber-800">Your basket contains restricted medications. Upload your licensed prescription above or complete scheduling with a verified PrescribeFlow clinician for validation.</p>
                    </div>
                  </div>
                )}

                {/* Shipping & Payment Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                  <div className="space-y-1.5 text-xs">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Deliver Shipping Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street name, landmark, City..."
                      className="w-full border rounded-lg px-3 py-2 bg-slate-50/50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Broker Gateway Selection</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setPaymentMethod('stripe')}
                        className={`p-2.5 rounded-lg border text-xs font-bold text-center cursor-pointer transition-all ${paymentMethod === 'stripe' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-slate-50'}`}
                      >
                        Stripe
                      </button>
                      <button
                        onClick={() => setPaymentMethod('razorpay')}
                        className={`p-2.5 rounded-lg border text-xs font-bold text-center cursor-pointer transition-all ${paymentMethod === 'razorpay' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-slate-50'}`}
                      >
                        Razorpay
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t flex justify-between items-center bg-slate-50 p-4 rounded-xl text-xs">
                  <div>
                    <span className="text-gray-450 uppercase tracking-wider block text-[10px] font-bold">Total charged basket</span>
                    <span className="font-black text-gray-900 text-lg">${cartTotal.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer flex items-center space-x-1"
                  >
                    <span>Place Order</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {orderStep === 'tracking' && placedOrder && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-6 max-w-md mx-auto text-center">
            <div className="h-12 w-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <Truck className="h-6 w-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-base text-gray-900">Shipment Dispatched!</h3>
              <p className="text-xs text-gray-500">Your medicines are sorted and on the way with our express delivery partner.</p>
            </div>

            <div className="bg-slate-50 p-4 border rounded-2xl text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className="text-gray-400">Shipment Code:</span>
                <span className="font-mono font-bold text-gray-800">{placedOrder.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total charge:</span>
                <span className="font-bold text-emerald-750">${placedOrder.total}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">State:</span>
                <span className="text-indigo-650 font-bold">{placedOrder.trackingStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Estimated Delivery:</span>
                <span className="text-emerald-700 font-bold">{placedOrder.eta}</span>
              </div>
            </div>

            <button
              onClick={() => { setOrderStep('browse'); }}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-750 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
