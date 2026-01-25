import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Switch } from '../components/ui/switch';
import { toast } from '../hooks/use-toast';
import { shippingPriorities, paymentMethods } from '../mock';
import { CreditCard, Smartphone, Building, Shield, Info, Loader2 } from 'lucide-react';
import InsuranceTermsDialog from '../components/InsuranceTermsDialog';
import { calculateInsurancePremium, InsuranceAPI } from '../utils/insurance';

const Checkout = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { cart, getCartTotal, clearCart } = useCart();
  const [purchasingInsurance, setPurchasingInsurance] = useState(false);
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const [insuranceDetails, setInsuranceDetails] = useState(null);
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    shippingPriority: 'overnight',
    paymentMethod: 'mpesa',
    mpesaPhone: '',
    notes: '',
    wantsInsurance: false
  });

  React.useEffect(() => {
    if (!loading && (!user || user.role !== 'customer')) {
      navigate('/login');
    }
    if (!loading && cart.length === 0) {
      navigate('/cart');
    }
    
    // Calculate insurance details when cart changes
    if (cart.length > 0) {
      const details = calculateInsurancePremium(cart);
      setInsuranceDetails(details);
    }
  }, [user, cart, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const calculateShippingFee = () => {
    const priority = shippingPriorities.find(p => p.value === formData.shippingPriority);
    const subtotal = getCartTotal();
    
    // Free shipping for orders over 50,000 KSh
    if (subtotal >= 50000) {
      return 0;
    }
    
    return priority?.baseFee || 500;
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleInsuranceToggle = (checked) => {
    if (checked) {
      // Show terms dialog when enabling insurance
      setTermsDialogOpen(true);
    } else {
      setFormData({ ...formData, wantsInsurance: false });
    }
  };

  const handleAcceptTerms = () => {
    setFormData({ ...formData, wantsInsurance: true });
    setTermsDialogOpen(false);
    toast({
      title: 'Insurance Added',
      description: 'Protection has been added to your order'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.fullName || !formData.email || !formData.phone || !formData.address || !formData.city) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    if (formData.paymentMethod === 'mpesa' && !formData.mpesaPhone) {
      toast({
        title: 'M-Pesa Number Required',
        description: 'Please enter your M-Pesa phone number',
        variant: 'destructive'
      });
      return;
    }

    // Show loading state if insurance is selected
    if (formData.wantsInsurance) {
      setPurchasingInsurance(true);
    }

    try {
      // Mock order creation
      const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      
      // Purchase insurance if selected
      let insurancePolicy = null;
      if (formData.wantsInsurance && insuranceDetails) {
        const policyData = {
          orderReference: orderId,
          customerEmail: formData.email,
          customerName: formData.fullName,
          customerPhone: formData.phone,
          declaredValue: insuranceDetails.totalCoverage,
          premium: insuranceDetails.premium,
          compensationAmount: insuranceDetails.compensation,
          items: cart.map(item => ({
            name: item.name,
            quantity: item.quantity,
            value: item.price * item.quantity,
            category: item.category
          }))
        };

        const insuranceResponse = await InsuranceAPI.purchasePolicy(policyData);
        
        if (insuranceResponse.success) {
          insurancePolicy = insuranceResponse.policy;
          
          // Send email notification
          await InsuranceAPI.sendPolicyEmail(formData.email, insurancePolicy);
          
          toast({
            title: 'Insurance Policy Issued',
            description: `Policy ${insurancePolicy.policyNumber} has been sent to your email`
          });
        }
      }
      
      // Store order in localStorage (mock)
      const orders = JSON.parse(localStorage.getItem('orders') || '[]');
      const insuranceCost = formData.wantsInsurance ? insuranceDetails.premium : 0;
      
      const newOrder = {
        id: orderId,
        items: cart,
        subtotal: getCartTotal(),
        shippingFee: calculateShippingFee(),
        insuranceFee: insuranceCost,
        total: getCartTotal() + calculateShippingFee() + insuranceCost,
        shippingAddress: `${formData.address}, ${formData.city}`,
        shippingPriority: formData.shippingPriority,
        paymentMethod: formData.paymentMethod,
        status: 'pending',
        createdAt: new Date().toISOString(),
        customerInfo: {
          name: formData.fullName,
          email: formData.email,
          phone: formData.phone
        },
        insurance: insurancePolicy ? {
          policyNumber: insurancePolicy.policyNumber,
          premium: insuranceDetails.premium,
          coverage: insuranceDetails.totalCoverage,
          compensation: insuranceDetails.compensation
        } : null
      };
      orders.push(newOrder);
      localStorage.setItem('orders', JSON.stringify(orders));

      clearCart();
      
      const successMessage = formData.wantsInsurance 
        ? `Order ${orderId} placed with insurance coverage! Policy details sent to ${formData.email}`
        : `Order ${orderId} has been placed`;
      
      toast({
        title: 'Order Placed Successfully!',
        description: successMessage
      });
      
      navigate('/orders');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to process order. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setPurchasingInsurance(false);
    }
  };

  const subtotal = getCartTotal();
  const shippingFee = calculateShippingFee();
  const insuranceFee = formData.wantsInsurance && insuranceDetails ? insuranceDetails.premium : 0;
  const total = subtotal + shippingFee + insuranceFee;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contact Information */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Contact Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0712345678"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Shipping Address */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Shipping Address</h2>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="address">Street Address *</Label>
                      <Textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        rows={2}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">City *</Label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="postalCode">Postal Code</Label>
                        <Input
                          id="postalCode"
                          name="postalCode"
                          value={formData.postalCode}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Shipping Priority */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Shipping Priority</h2>
                  <RadioGroup
                    value={formData.shippingPriority}
                    onValueChange={(value) => setFormData({ ...formData, shippingPriority: value })}
                  >
                    {shippingPriorities.map((priority) => (
                      <div key={priority.value} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={priority.value} id={priority.value} />
                        <Label htmlFor={priority.value} className="flex-1 cursor-pointer">
                          <div className="flex justify-between">
                            <span className="font-medium">{priority.label}</span>
                            <span className="text-gray-600">
                              {subtotal >= 50000 ? 'FREE' : `KSh ${priority.baseFee}`}
                            </span>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                  {subtotal >= 50000 && (
                    <p className="text-sm text-green-600 mt-2">
                      🎉 You qualify for free shipping!
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Insurance Option */}
              <Card className="border-2 border-blue-200">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Shield className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">Protect Your Order</h2>
                        <p className="text-sm text-gray-600">Optional insurance coverage by <span className="font-semibold text-blue-700">BRITAM INSURANCE</span></p>
                      </div>
                    </div>
                    <Switch
                      checked={formData.wantsInsurance}
                      onCheckedChange={handleInsuranceToggle}
                    />
                  </div>

                  {formData.wantsInsurance && insuranceDetails && (
                    <div className="space-y-4 mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-blue-700 font-medium">Coverage Amount</p>
                          <p className="text-lg font-bold text-blue-900">
                            KSh {insuranceDetails.totalCoverage.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-blue-700 font-medium">Compensation (90%)</p>
                          <p className="text-lg font-bold text-blue-900">
                            KSh {insuranceDetails.compensation.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {insuranceDetails.breakdown && (
                        <div className="space-y-2 pt-3 border-t border-blue-300">
                          <p className="text-xs font-semibold text-blue-800">Premium Breakdown:</p>
                          {insuranceDetails.breakdown.perishable.value > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-blue-700">Perishable/Fragile (3%):</span>
                              <span className="font-medium text-blue-900">
                                KSh {insuranceDetails.breakdown.perishable.premium.toLocaleString()}
                              </span>
                            </div>
                          )}
                          {insuranceDetails.breakdown.fragile.value > 0 && insuranceDetails.breakdown.fragile.value !== insuranceDetails.breakdown.perishable.value && (
                            <div className="flex justify-between text-sm">
                              <span className="text-blue-700">Fragile Items (3%):</span>
                              <span className="font-medium text-blue-900">
                                KSh {insuranceDetails.breakdown.fragile.premium.toLocaleString()}
                              </span>
                            </div>
                          )}
                          {insuranceDetails.breakdown.ordinary.value > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-blue-700">Ordinary Items (1.5%):</span>
                              <span className="font-medium text-blue-900">
                                KSh {insuranceDetails.breakdown.ordinary.premium.toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="bg-white p-3 rounded border border-blue-200 flex items-start gap-2">
                        <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-blue-900">
                          <p className="font-semibold mb-1">Underwritten by BRITAM INSURANCE</p>
                          <p>
                            Coverage includes loss, damage, or theft during transit. Valid for 30 days from purchase. 
                            Claims processed within 7-14 business days. Policy details will be emailed to you.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!formData.wantsInsurance && insuranceDetails && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-sm text-gray-700">
                        <strong>Add insurance for just KSh {insuranceDetails.premium.toLocaleString()}</strong>
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        Get up to KSh {insuranceDetails.compensation.toLocaleString()} compensation if anything goes wrong during delivery
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Payment Method</h2>
                  <RadioGroup
                    value={formData.paymentMethod}
                    onValueChange={(value) => setFormData({ ...formData, paymentMethod: value })}
                  >
                    {paymentMethods.map((method) => (
                      <div key={method.value} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={method.value} id={method.value} />
                        <Label htmlFor={method.value} className="flex-1 cursor-pointer flex items-center gap-2">
                          {method.value === 'mpesa' && <Smartphone className="h-5 w-5 text-green-600" />}
                          {method.value === 'card' && <CreditCard className="h-5 w-5 text-blue-600" />}
                          {method.value === 'bank' && <Building className="h-5 w-5 text-gray-600" />}
                          <span className="font-medium">{method.label}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>

                  {formData.paymentMethod === 'mpesa' && (
                    <div className="mt-4">
                      <Label htmlFor="mpesaPhone">M-Pesa Phone Number *</Label>
                      <Input
                        id="mpesaPhone"
                        name="mpesaPhone"
                        value={formData.mpesaPhone}
                        onChange={handleInputChange}
                        placeholder="0712345678"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        You will receive an M-Pesa prompt on this number
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Order Notes */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Order Notes (Optional)</h2>
                  <Textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Any special instructions for delivery?"
                    rows={3}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <Card className="sticky top-24">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

                  {/* Cart Items */}
                  <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
                    {cart.map((item) => (
                      <div key={item.id} className="flex gap-3">
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm line-clamp-2">{item.name}</p>
                          <p className="text-sm text-gray-600">
                            {item.quantity} x KSh {item.price.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Price Breakdown */}
                  <div className="space-y-3 border-t pt-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">KSh {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping Fee</span>
                      <span className="font-medium">
                        {shippingFee === 0 ? 'FREE' : `KSh ${shippingFee.toLocaleString()}`}
                      </span>
                    </div>
                    {formData.wantsInsurance && insuranceDetails && (
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1">
                          <Shield className="h-4 w-4 text-blue-600" />
                          <span className="text-blue-700 font-medium">Insurance</span>
                        </div>
                        <span className="font-medium text-blue-700">
                          KSh {insuranceDetails.premium.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="border-t pt-3">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span className="text-orange-600">KSh {total.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-orange-600 hover:bg-orange-700 text-lg py-6 mt-6"
                    disabled={purchasingInsurance}
                  >
                    {purchasingInsurance ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing Insurance...
                      </>
                    ) : (
                      'Place Order'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>

        {/* Insurance Terms Dialog */}
        <InsuranceTermsDialog
          open={termsDialogOpen}
          onOpenChange={setTermsDialogOpen}
          onAccept={handleAcceptTerms}
          insuranceDetails={insuranceDetails}
        />
      </div>
    </div>
  );
};

export default Checkout;