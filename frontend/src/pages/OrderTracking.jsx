import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { toast } from '../hooks/use-toast';
import { ordersAPI } from '../services/api';
import { ORDER_STATUSES } from '../mock';
import { 
  Package, 
  Truck, 
  Building2, 
  CheckCircle2, 
  Clock, 
  Search,
  MapPin,
  Loader2,
  AlertCircle,
  XCircle
} from 'lucide-react';

const OrderTracking = () => {
  const [searchParams] = useSearchParams();
  const initialTrackingNumber = searchParams.get('tracking') || '';
  
  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber);
  const [orderData, setOrderData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const trackingSteps = [
    { 
      status: 'pending', 
      label: 'Order Placed', 
      icon: Package,
      description: 'Your order has been received'
    },
    { 
      status: 'confirmed', 
      label: 'Confirmed', 
      icon: CheckCircle2,
      description: 'Order confirmed and being prepared'
    },
    { 
      status: 'in-transit-shipper', 
      label: 'Pickup', 
      icon: Truck,
      description: 'Vehicle en route to collect package'
    },
    { 
      status: 'collected', 
      label: 'Collected', 
      icon: Package,
      description: 'Package collected from business'
    },
    { 
      status: 'in-transit-sorting', 
      label: 'Sorting', 
      icon: Building2,
      description: 'Package at sorting facility'
    },
    { 
      status: 'in-transit-delivery', 
      label: 'Out for Delivery', 
      icon: Truck,
      description: 'Package is on its way to you'
    },
    { 
      status: 'delivered', 
      label: 'Delivered', 
      icon: CheckCircle2,
      description: 'Successfully delivered'
    }
  ];

  const handleTrack = async (e) => {
    e?.preventDefault();
    if (!trackingNumber.trim()) {
      toast({
        title: 'Enter Tracking Number',
        description: 'Please enter a valid tracking number',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    setError(null);
    setOrderData(null);

    try {
      const data = await ordersAPI.track(trackingNumber.trim());
      setOrderData(data);
    } catch (err) {
      setError(err.message || 'Order not found');
      toast({
        title: 'Not Found',
        description: 'Could not find order with this tracking number',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentStepIndex = (status) => {
    // Handle cancelled/returned/failed statuses
    if (['cancelled', 'returned', 'failed-delivery'].includes(status)) {
      return -1;
    }
    
    const index = trackingSteps.findIndex(step => step.status === status);
    if (index !== -1) return index;
    
    // Handle intermediate statuses
    if (status === 'at-sorting-center') return 4;
    if (status === 'out-for-delivery') return 5;
    
    return 0;
  };

  const getStatusInfo = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    return statusConfig || { label: status, description: '', color: 'gray' };
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-KE', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isSpecialStatus = (status) => {
    return ['cancelled', 'returned', 'failed-delivery'].includes(status);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Track Your Order</h1>
          <p className="text-gray-600">Enter your tracking number to see real-time updates</p>
        </div>

        {/* Search Box */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <form onSubmit={handleTrack} className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Enter tracking number (e.g., EPH-TRK-XXXXXXXX)"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                  className="pl-10 h-12 text-lg"
                  data-testid="tracking-input"
                />
              </div>
              <Button 
                type="submit" 
                className="bg-orange-600 hover:bg-orange-700 h-12 px-8"
                disabled={isLoading}
                data-testid="track-button"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Tracking...
                  </>
                ) : (
                  'Track Order'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error State */}
        {error && !isLoading && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 text-red-600">
                <AlertCircle className="h-6 w-6" />
                <div>
                  <p className="font-semibold">Order Not Found</p>
                  <p className="text-sm">Please check your tracking number and try again.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order Tracking Result */}
        {orderData && (
          <div className="space-y-6" data-testid="tracking-result">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">Order Status</CardTitle>
                    <p className="text-gray-500 mt-1">Tracking: {orderData.tracking_number}</p>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-lg px-4 py-1 ${
                      orderData.status === 'delivered' 
                        ? 'bg-green-100 text-green-800 border-green-300'
                        : isSpecialStatus(orderData.status)
                        ? 'bg-red-100 text-red-800 border-red-300'
                        : 'bg-orange-100 text-orange-800 border-orange-300'
                    }`}
                  >
                    {getStatusInfo(orderData.status).label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Delivery Address:</span>
                    <span className="font-medium">{orderData.shipping_address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Order Date:</span>
                    <span className="font-medium">{formatDate(orderData.created_at)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Special Status Display */}
            {isSpecialStatus(orderData.status) && (
              <Card className="border-red-200">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                      <XCircle className="h-8 w-8 text-red-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-red-800">
                        {getStatusInfo(orderData.status).label}
                      </h3>
                      <p className="text-gray-600">{getStatusInfo(orderData.status).description}</p>
                      {orderData.status === 'cancelled' && (
                        <p className="text-sm text-gray-500 mt-2">
                          If you have questions, please contact our support team.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tracking Timeline */}
            {!isSpecialStatus(orderData.status) && (
              <Card>
                <CardHeader>
                  <CardTitle>Tracking Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    {trackingSteps.map((step, index) => {
                      const currentStep = getCurrentStepIndex(orderData.status);
                      const isCompleted = index <= currentStep;
                      const isCurrent = index === currentStep;
                      const Icon = step.icon;

                      return (
                        <div key={step.status} className="flex items-start mb-8 last:mb-0">
                          {/* Timeline Line */}
                          <div className="relative flex flex-col items-center mr-4">
                            <div 
                              className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                                isCompleted 
                                  ? 'bg-orange-600 border-orange-600 text-white' 
                                  : 'bg-white border-gray-300 text-gray-400'
                              } ${isCurrent ? 'ring-4 ring-orange-200 scale-110' : ''}`}
                            >
                              <Icon className="h-6 w-6" />
                            </div>
                            {index < trackingSteps.length - 1 && (
                              <div 
                                className={`w-0.5 h-16 transition-all duration-500 ${
                                  index < currentStep ? 'bg-orange-600' : 'bg-gray-200'
                                }`}
                              />
                            )}
                          </div>

                          {/* Step Content */}
                          <div className={`flex-1 pt-2 ${isCompleted ? '' : 'opacity-50'}`}>
                            <div className="flex items-center gap-2">
                              <h4 className={`font-semibold ${isCompleted ? 'text-gray-900' : 'text-gray-500'}`}>
                                {step.label}
                              </h4>
                              {isCurrent && (
                                <Badge className="bg-orange-600 text-white animate-pulse">
                                  Current
                                </Badge>
                              )}
                              {isCompleted && !isCurrent && (
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{step.description}</p>
                            {isCurrent && orderData.status !== 'delivered' && (
                              <p className="text-xs text-orange-600 mt-2 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                In progress...
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Delivery Complete Message */}
            {orderData.status === 'delivered' && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                      <CheckCircle2 className="h-8 w-8 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-green-800">Package Delivered!</h3>
                      <p className="text-gray-600">Your order has been successfully delivered.</p>
                      <p className="text-sm text-gray-500 mt-2">Thank you for shopping with EPH!</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Need Help Section */}
            <Card className="bg-gray-50">
              <CardContent className="pt-6">
                <div className="text-center">
                  <h4 className="font-semibold text-gray-900 mb-2">Need Help?</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    If you have any questions about your order, contact our support team.
                  </p>
                  <Button variant="outline" className="border-orange-600 text-orange-600 hover:bg-orange-50">
                    Contact Support
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* No Search Yet */}
        {!orderData && !error && !isLoading && (
          <Card className="text-center py-12">
            <CardContent>
              <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">Track Your Shipment</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                Enter your EPH tracking number above to see the current status and 
                estimated delivery time for your order.
              </p>
              <div className="mt-6 text-sm text-gray-400">
                <p>Tracking numbers start with <span className="font-mono">EPH-TRK-</span></p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default OrderTracking;
