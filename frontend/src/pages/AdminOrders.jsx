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