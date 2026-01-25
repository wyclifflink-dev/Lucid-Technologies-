import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from '../hooks/use-toast';
import { Package, RotateCcw, CheckCircle, XCircle, Clock } from 'lucide-react';

const Returns = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [returns, setReturns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [returnRequest, setReturnRequest] = useState({
    orderId: '',
    reason: '',
    description: ''
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== 'customer')) {
      navigate('/login');
      return;
    }

    if (user) {
      // Load orders and returns from localStorage
      const storedOrders = JSON.parse(localStorage.getItem('orders') || '[]');
      const storedReturns = JSON.parse(localStorage.getItem('returns') || '[]');
      
      // Filter delivered orders that can be returned
      const returnableOrders = storedOrders.filter(o => o.status === 'delivered' || o.status === 'shipped');
      setOrders(returnableOrders);
      setReturns(storedReturns);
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

  const handleSubmitReturn = () => {
    if (!returnRequest.orderId || !returnRequest.reason) {
      toast({
        title: 'Missing Information',
        description: 'Please select an order and reason',
        variant: 'destructive'
      });
      return;
    }

    const order = orders.find(o => o.id === returnRequest.orderId);
    const newReturn = {
      id: 'RET-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      orderId: returnRequest.orderId,
      orderDetails: order,
      reason: returnRequest.reason,
      description: returnRequest.description,
      status: 'pending',
      requestDate: new Date().toISOString(),
      refundAmount: order.total
    };

    const updatedReturns = [...returns, newReturn];
    setReturns(updatedReturns);
    localStorage.setItem('returns', JSON.stringify(updatedReturns));

    toast({
      title: 'Return Request Submitted',
      description: `Return request ${newReturn.id} has been submitted`
    });

    setDialogOpen(false);
    setReturnRequest({ orderId: '', reason: '', description: '' });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-blue-600" />;
      default:
        return <Package className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Returns & Refunds</h1>
            <p className="text-gray-600">Manage your return requests</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700">
                <RotateCcw className="h-4 w-4 mr-2" />
                Request Return
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Request Return</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Select Order</Label>
                  <Select value={returnRequest.orderId} onValueChange={(value) => setReturnRequest({ ...returnRequest, orderId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an order" />
                    </SelectTrigger>
                    <SelectContent>
                      {orders.map((order) => (
                        <SelectItem key={order.id} value={order.id}>
                          Order #{order.id} - KSh {order.total.toLocaleString()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Return Reason</Label>
                  <Select value={returnRequest.reason} onValueChange={(value) => setReturnRequest({ ...returnRequest, reason: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="defective">Defective or damaged product</SelectItem>
                      <SelectItem value="wrong-item">Wrong item received</SelectItem>
                      <SelectItem value="not-as-described">Not as described</SelectItem>
                      <SelectItem value="quality">Quality issues</SelectItem>
                      <SelectItem value="changed-mind">Changed my mind</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="description">Additional Details</Label>
                  <Textarea
                    id="description"
                    value={returnRequest.description}
                    onChange={(e) => setReturnRequest({ ...returnRequest, description: e.target.value })}
                    placeholder="Please provide more details about the issue..."
                    rows={4}
                  />
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-900">
                    <strong>Return Policy:</strong> Items can be returned within 14 days of delivery. 
                    Refunds will be processed within 5-7 business days after approval.
                  </p>
                </div>

                <Button onClick={handleSubmitReturn} className="w-full bg-orange-600 hover:bg-orange-700">
                  Submit Return Request
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Return Requests */}
        {returns.length > 0 ? (
          <div className="space-y-6">
            {returns.map((returnItem) => (
              <Card key={returnItem.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {getStatusIcon(returnItem.status)}
                      <div>
                        <CardTitle className="text-lg">Return #{returnItem.id}</CardTitle>
                        <p className="text-sm text-gray-600">
                          Order #{returnItem.orderId} • Requested on {new Date(returnItem.requestDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(returnItem.status)}>
                      {returnItem.status.charAt(0).toUpperCase() + returnItem.status.slice(1)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Reason</p>
                        <p className="font-medium capitalize">{returnItem.reason.replace('-', ' ')}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Refund Amount</p>
                        <p className="font-medium text-orange-600">KSh {returnItem.refundAmount.toLocaleString()}</p>
                      </div>
                    </div>

                    {returnItem.description && (
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Description</p>
                        <p className="text-sm">{returnItem.description}</p>
                      </div>
                    )}

                    {returnItem.status === 'pending' && (
                      <div className="bg-yellow-50 p-3 rounded-lg">
                        <p className="text-sm text-yellow-900">
                          Your return request is being reviewed. We'll notify you once it's processed.
                        </p>
                      </div>
                    )}

                    {returnItem.status === 'approved' && (
                      <div className="bg-green-50 p-3 rounded-lg">
                        <p className="text-sm text-green-900">
                          Your return has been approved! Please ship the item back to us.
                        </p>
                      </div>
                    )}

                    {returnItem.status === 'completed' && (
                      <div className="bg-blue-50 p-3 rounded-lg">
                        <p className="text-sm text-blue-900">
                          Refund of KSh {returnItem.refundAmount.toLocaleString()} has been processed to your account.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-16 text-center">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Return Requests</h3>
              <p className="text-gray-600 mb-6">You haven't requested any returns yet</p>
              {orders.length > 0 && (
                <Button
                  onClick={() => setDialogOpen(true)}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  Request a Return
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Returns;