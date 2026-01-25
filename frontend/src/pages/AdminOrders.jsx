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
                  <TableHead>Assigned Vehicle</TableHead>
                  <TableHead>Actions</TableHead>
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
                      <Badge variant="outline" className={getStatusColor(order.status)}>
                        {getStatusLabel(order.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {order.assignedVehicle ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {fleet.find(v => v.id === order.assignedVehicle)?.vehicleNumber || order.assignedVehicle}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Not assigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {order.status === 'pending' && !order.assignedVehicle ? (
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
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditOrder(order)}
                          className="gap-2"
                        >
                          <Edit className="h-4 w-4" />
                          Manage
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Edit Order Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Manage Order {editingOrder?.id}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {/* Current Status Display */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Current Status</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Status:</p>
                    <Badge variant="outline" className={`mt-1 ${getStatusColor(editingOrder?.status)}`}>
                      {getStatusLabel(editingOrder?.status)}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-gray-600">Vehicle:</p>
                    <p className="font-medium mt-1">
                      {editingOrder?.assignedVehicle 
                        ? fleet.find(v => v.id === editingOrder.assignedVehicle)?.vehicleNumber 
                        : 'Not assigned'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Update Status */}
              <div>
                <Label className="text-base font-semibold mb-3 block">Update Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        <div className="flex flex-col items-start py-1">
                          <span className="font-medium">{status.label}</span>
                          <span className="text-xs text-gray-500">{status.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Reassign Vehicle */}
              <div>
                <Label className="text-base font-semibold mb-3 block flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Reassign Vehicle
                </Label>
                <Select value={newVehicle} onValueChange={setNewVehicle}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No vehicle (unassign)</SelectItem>
                    {fleet.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        <div className="flex items-center justify-between gap-4">
                          <span>{vehicle.vehicleNumber}</span>
                          <Badge 
                            variant="outline" 
                            className={
                              vehicle.status === 'available'
                                ? 'bg-green-100 text-green-800 border-green-300'
                                : 'bg-gray-100 text-gray-600 border-gray-300'
                            }
                          >
                            {vehicle.status}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-2">
                  Current vehicle will be freed and new vehicle will be assigned to this order
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateOrder} className="bg-orange-600 hover:bg-orange-700">
                Update Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;