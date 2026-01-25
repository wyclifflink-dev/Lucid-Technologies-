import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Package, Truck, CheckCircle, Clock, MapPin, Home, Building2, TruckIcon } from 'lucide-react';
import { ORDER_STATUSES } from '../mock';

const Orders = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'customer')) {
      navigate('/login');
      return;
    }

    if (user) {
      // Load orders from localStorage
      const storedOrders = JSON.parse(localStorage.getItem('orders') || '[]');
      setOrders(storedOrders);
    }
  }, [user, loading, navigate]);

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

  const getStatusIcon = (status) => {
    const iconMap = {
      'pending': <Clock className="h-5 w-5 text-yellow-600" />,
      'confirmed': <CheckCircle className="h-5 w-5 text-blue-600" />,
      'in-transit-shipper': <Truck className="h-5 w-5 text-indigo-600" />,
      'collected': <Package className="h-5 w-5 text-purple-600" />,
      'in-transit-sorting': <TruckIcon className="h-5 w-5 text-violet-600" />,
      'at-sorting-center': <Building2 className="h-5 w-5 text-pink-600" />,
      'in-transit-delivery': <MapPin className="h-5 w-5 text-cyan-600" />,
      'out-for-delivery': <Home className="h-5 w-5 text-teal-600" />,
      'delivered': <CheckCircle className="h-5 w-5 text-green-600" />,
      'failed-delivery': <Clock className="h-5 w-5 text-orange-600" />,
      'returned': <Package className="h-5 w-5 text-red-600" />,
      'cancelled': <Clock className="h-5 w-5 text-gray-600" />
    };
    return iconMap[status] || <Package className="h-5 w-5 text-gray-600" />;
  };

  const getStatusColor = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    if (!statusConfig) return 'bg-gray-100 text-gray-800';
    
    const colorMap = {
      yellow: 'bg-yellow-100 text-yellow-800',
      blue: 'bg-blue-100 text-blue-800',
      indigo: 'bg-indigo-100 text-indigo-800',
      purple: 'bg-purple-100 text-purple-800',
      violet: 'bg-violet-100 text-violet-800',
      pink: 'bg-pink-100 text-pink-800',
      cyan: 'bg-cyan-100 text-cyan-800',
      teal: 'bg-teal-100 text-teal-800',
      green: 'bg-green-100 text-green-800',
      orange: 'bg-orange-100 text-orange-800',
      red: 'bg-red-100 text-red-800',
      gray: 'bg-gray-100 text-gray-800'
    };
    
    return colorMap[statusConfig.color] || colorMap.gray;
  };

  const getStatusLabel = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    return statusConfig ? statusConfig.label : status;
  };

  const getStatusDescription = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    return statusConfig ? statusConfig.description : '';
  };

  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Orders Yet</h2>
          <p className="text-gray-600 mb-6">Start shopping to see your orders here!</p>
          <Button
            onClick={() => navigate('/products')}
            className="bg-orange-600 hover:bg-orange-700"
          >
            Browse Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                  <div className="flex items-center gap-4">
                    {getStatusIcon(order.status)}
                    <div>
                      <h3 className="font-bold text-lg">Order #{order.id}</h3>
                      <p className="text-sm text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString('en-KE', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className={getStatusColor(order.status)}>
                      {getStatusLabel(order.status)}
                    </Badge>
                    <p className="text-xs text-gray-600 mt-1">
                      {getStatusDescription(order.status)}
                    </p>
                  </div>
                </div>

                {/* Order Items */}
                <div className="space-y-3 mb-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex gap-4 items-center">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="w-16 h-16 object-cover rounded"
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-gray-600">
                          Quantity: {item.quantity} × KSh {item.price.toLocaleString()}
                        </p>
                      </div>
                      <p className="font-medium">
                        KSh {(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Order Summary */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span>KSh {order.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping Fee:</span>
                    <span>
                      {order.shippingFee === 0 ? 'FREE' : `KSh ${order.shippingFee.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t">
                    <span>Total:</span>
                    <span className="text-orange-600">KSh {order.total.toLocaleString()}</span>
                  </div>
                </div>

                {/* Shipping Info */}
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">
                    <span className="font-medium">Shipping to:</span> {order.shippingAddress}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Payment:</span> {order.paymentMethod.toUpperCase()}
                  </p>
                  {order.trackingNumber && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Tracking:</span> {order.trackingNumber}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Orders;