import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import AdminLayout from '../components/AdminLayout';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from '../hooks/use-toast';
import { 
  Package, 
  Users, 
  Truck, 
  Warehouse, 
  DollarSign,
  Check,
  X,
  Plus
} from 'lucide-react';
import { mockBusinesses, mockOrders, mockFleetVehicles, mockWarehouses } from '../mock';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [businesses, setBusinesses] = useState(mockBusinesses);
  const [orders, setOrders] = useState(mockOrders);
  const [fleet, setFleet] = useState(mockFleetVehicles);
  const [warehouses, setWarehouses] = useState(mockWarehouses);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    vehicleNumber: '',
    type: '',
    driver: '',
    capacity: ''
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      navigate('/login');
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

  const handleApproveBusiness = (businessId) => {
    const updated = businesses.map(b => 
      b.id === businessId ? { ...b, status: 'approved' } : b
    );
    setBusinesses(updated);
    toast({
      title: 'Business Approved',
      description: 'Business has been approved successfully'
    });
  };

  const handleRejectBusiness = (businessId) => {
    const updated = businesses.map(b => 
      b.id === businessId ? { ...b, status: 'rejected' } : b
    );
    setBusinesses(updated);
    toast({
      title: 'Business Rejected',
      description: 'Business has been rejected',
      variant: 'destructive'
    });
  };

  const handleAssignVehicle = (orderId, vehicleId) => {
    const updated = orders.map(o => 
      o.id === orderId ? { ...o, assignedVehicle: vehicleId, status: 'shipped' } : o
    );
    setOrders(updated);
    
    const updatedFleet = fleet.map(v =>
      v.id === vehicleId ? { ...v, status: 'in-transit', currentOrder: orderId } : v
    );
    setFleet(updatedFleet);

    toast({
      title: 'Vehicle Assigned',
      description: `Order ${orderId} has been assigned to vehicle`
    });
  };

  const handleAddVehicle = () => {
    if (!newVehicle.vehicleNumber || !newVehicle.type || !newVehicle.driver) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    const vehicle = {
      id: 'VEH-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      ...newVehicle,
      status: 'available',
      location: 'Nairobi Warehouse'
    };

    setFleet([...fleet, vehicle]);
    toast({
      title: 'Vehicle Added',
      description: `${vehicle.vehicleNumber} has been added to the fleet`
    });

    setDialogOpen(false);
    setNewVehicle({
      vehicleNumber: '',
      type: '',
      driver: '',
      capacity: ''
    });
  };

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const pendingBusinesses = businesses.filter(b => b.status === 'pending').length;

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Overview</h1>
          <p className="text-gray-600">Welcome to EPH Admin Portal</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Businesses</p>
                  <p className="text-2xl font-bold">{businesses.length}</p>
                </div>
                <Users className="h-10 w-10 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending Approvals</p>
                  <p className="text-2xl font-bold">{pendingBusinesses}</p>
                </div>
                <Package className="h-10 w-10 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold">{orders.length}</p>
                </div>
                <Package className="h-10 w-10 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Fleet Vehicles</p>
                  <p className="text-2xl font-bold">{fleet.length}</p>
                </div>
                <Truck className="h-10 w-10 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <p className="text-xl font-bold">KSh {totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="h-10 w-10 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold mb-4">Recent Activities</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium">New business registered</p>
                      <p className="text-xs text-gray-600">Fresh Groceries Ltd</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">2 hours ago</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium">Order dispatched</p>
                      <p className="text-xs text-gray-600">Order #ORD-002</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">5 hours ago</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-orange-600 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium">Vehicle maintenance</p>
                      <p className="text-xs text-gray-600">KCB 789C</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">1 day ago</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold mb-4">Pending Actions</h3>
              <div className="space-y-3">
                {pendingBusinesses > 0 && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm font-medium text-yellow-900">
                      {pendingBusinesses} business{pendingBusinesses > 1 ? 'es' : ''} awaiting approval
                    </p>
                    <button
                      onClick={() => window.location.href = '/admin/businesses'}
                      className="text-xs text-orange-600 hover:text-orange-700 mt-1"
                    >
                      Review now →
                    </button>
                  </div>
                )}
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">
                    {orders.filter(o => o.status === 'pending').length} orders ready for dispatch
                  </p>
                  <button
                    onClick={() => window.location.href = '/admin/orders'}
                    className="text-xs text-orange-600 hover:text-orange-700 mt-1"
                  >
                    Assign vehicles →
                  </button>
                </div>
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm font-medium text-green-900">
                    All systems operational
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Fleet: {fleet.filter(v => v.status === 'available').length} vehicles available</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
