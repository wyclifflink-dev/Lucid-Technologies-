import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from '../hooks/use-toast';
import { mockOrders, mockFleetVehicles, ORDER_STATUSES } from '../mock';
import { RefreshCw, Edit } from 'lucide-react';

const AdminOrders = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState(mockOrders);
  const [fleet, setFleet] = useState(mockFleetVehicles);
  const [editingOrder, setEditingOrder] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [newVehicle, setNewVehicle] = useState('');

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

  const handleAssignVehicle = (orderId, vehicleId) => {
    const updated = orders.map(o => 
      o.id === orderId ? { ...o, assignedVehicle: vehicleId, status: 'in-transit-shipper' } : o
    );
    setOrders(updated);
    
    const updatedFleet = fleet.map(v =>
      v.id === vehicleId ? { ...v, status: 'in-transit', currentOrder: orderId } : v
    );
    setFleet(updatedFleet);

    toast({
      title: 'Vehicle Assigned',
      description: `Order ${orderId} has been assigned to vehicle ${vehicleId}`
    });
  };

  const handleEditOrder = (order) => {
    setEditingOrder(order);
    setNewStatus(order.status);
    setNewVehicle(order.assignedVehicle || '');
    setDialogOpen(true);
  };

  const handleUpdateOrder = () => {
    if (!editingOrder) return;

    const updated = orders.map(o => {
      if (o.id === editingOrder.id) {
        const updatedOrder = { ...o };
        
        // Update status if changed
        if (newStatus && newStatus !== o.status) {
          updatedOrder.status = newStatus;
        }

        // Update vehicle if changed
        if (newVehicle !== o.assignedVehicle) {
          // Free up old vehicle if it exists
          if (o.assignedVehicle) {
            const updatedFleet = fleet.map(v =>
              v.id === o.assignedVehicle ? { ...v, status: 'available', currentOrder: null } : v
            );
            setFleet(updatedFleet);
          }

          // Assign new vehicle
          if (newVehicle) {
            updatedOrder.assignedVehicle = newVehicle;
            const updatedFleet = fleet.map(v =>
              v.id === newVehicle ? { ...v, status: 'in-transit', currentOrder: o.id } : v
            );
            setFleet(updatedFleet);
          } else {
            updatedOrder.assignedVehicle = null;
          }
        }

        return updatedOrder;
      }
      return o;
    });

    setOrders(updated);
    setDialogOpen(false);
    
    toast({
      title: 'Order Updated',
      description: `Order ${editingOrder.id} has been updated successfully`
    });
  };

  const getStatusColor = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    if (!statusConfig) return 'bg-gray-100 text-gray-800 border-gray-300';
    
    const colorMap = {
      yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      blue: 'bg-blue-100 text-blue-800 border-blue-300',
      indigo: 'bg-indigo-100 text-indigo-800 border-indigo-300',
      purple: 'bg-purple-100 text-purple-800 border-purple-300',
      violet: 'bg-violet-100 text-violet-800 border-violet-300',
      pink: 'bg-pink-100 text-pink-800 border-pink-300',
      cyan: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      teal: 'bg-teal-100 text-teal-800 border-teal-300',
      green: 'bg-green-100 text-green-800 border-green-300',
      orange: 'bg-orange-100 text-orange-800 border-orange-300',
      red: 'bg-red-100 text-red-800 border-red-300',
      gray: 'bg-gray-100 text-gray-800 border-gray-300'
    };
    
    return colorMap[statusConfig.color] || colorMap.gray;
  };

  const getStatusLabel = (status) => {
    const statusConfig = ORDER_STATUSES.find(s => s.value === status);
    return statusConfig ? statusConfig.label : status;
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Management</h1>
          <p className="text-gray-600">Manage and assign orders to fleet vehicles</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Shipping Address</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assign Vehicle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.id}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{order.customerName}</p>
                        <p className="text-sm text-gray-600">{order.customerEmail}</p>
                      </div>
                    </TableCell>
                    <TableCell>KSh {order.total.toLocaleString()}</TableCell>
                    <TableCell className="max-w-xs truncate">{order.shippingAddress}</TableCell>
                    <TableCell className="capitalize">{order.shippingPriority}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          order.status === 'delivered'
                            ? 'bg-green-100 text-green-800 border-green-300'
                            : order.status === 'shipped'
                            ? 'bg-blue-100 text-blue-800 border-blue-300'
                            : 'bg-yellow-100 text-yellow-800 border-yellow-300'
                        }
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {order.status === 'pending' && (
                        <Select onValueChange={(value) => handleAssignVehicle(order.id, value)}>
                          <SelectTrigger className="w-40">
                            <SelectValue placeholder="Assign" />
                          </SelectTrigger>
                          <SelectContent>
                            {fleet
                              .filter(v => v.status === 'available')
                              .map((vehicle) => (
                                <SelectItem key={vehicle.id} value={vehicle.id}>
                                  {vehicle.vehicleNumber}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      )}
                      {order.assignedVehicle && (
                        <span className="text-sm text-green-600">Assigned</span>
                      )}
                      {order.status === 'shipped' && !order.assignedVehicle && (
                        <span className="text-sm text-blue-600">In Transit</span>
                      )}
                      {order.status === 'delivered' && (
                        <span className="text-sm text-green-600">Delivered</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;