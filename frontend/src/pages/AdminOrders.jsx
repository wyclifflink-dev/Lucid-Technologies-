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
  DialogFooter,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from '../hooks/use-toast';
import { ordersAPI, fleetAPI } from '../services/api';
import { ORDER_STATUSES } from '../mock';
import { RefreshCw, Edit, Loader2 } from 'lucide-react';

const AdminOrders = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [editingOrder, setEditingOrder] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [newVehicle, setNewVehicle] = useState('unassigned');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [ordersData, fleetData] = await Promise.all([
        ordersAPI.getAll(),
        fleetAPI.getAll()
      ]);
      setOrders(ordersData);
      setFleet(fleetData);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load data: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (loading || isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto" />
            <p className="mt-4 text-gray-600">Loading orders...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const handleAssignVehicle = async (orderId, vehicleId) => {
    try {
      await fleetAPI.assignToOrder(vehicleId, orderId);
      
      toast({
        title: 'Vehicle Assigned',
        description: `Order ${orderId} has been assigned to vehicle ${vehicleId}`
      });
      
      // Refresh data
      fetchData();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to assign vehicle: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const handleEditOrder = (order) => {
    setEditingOrder(order);
    setNewStatus(order.status);
    setNewVehicle(order.assigned_vehicle || 'unassigned');
    setDialogOpen(true);
  };

  const handleUpdateOrder = async () => {
    if (!editingOrder) return;

    setIsUpdating(true);
    try {
      const updateData = {};
      
      // Update status if changed
      if (newStatus && newStatus !== editingOrder.status) {
        updateData.status = newStatus;
      }

      // Update vehicle if changed
      const actualNewVehicle = newVehicle === 'unassigned' ? null : newVehicle;
      if (actualNewVehicle !== editingOrder.assigned_vehicle) {
        updateData.assigned_vehicle = newVehicle;
      }

      if (Object.keys(updateData).length > 0) {
        await ordersAPI.update(editingOrder.id, updateData);
      }

      setDialogOpen(false);
      
      toast({
        title: 'Order Updated',
        description: `Order ${editingOrder.id} has been updated successfully`
      });

      // Refresh data
      fetchData();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update order: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsUpdating(false);
    }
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
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Management</h1>
            <p className="text-gray-600">Manage and assign orders to fleet vehicles</p>
          </div>
          <Button onClick={fetchData} variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Orders ({orders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No orders found
              </div>
            ) : (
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
                      <TableCell className="font-medium">{order.id.slice(0, 8)}...</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{order.customer_name}</p>
                          <p className="text-sm text-gray-600">{order.customer_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>KSh {order.total.toLocaleString()}</TableCell>
                      <TableCell className="max-w-xs truncate">{order.shipping_address}</TableCell>
                      <TableCell className="capitalize">{order.shipping_priority}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusColor(order.status)}>
                          {getStatusLabel(order.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {order.assigned_vehicle ? (
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {fleet.find(v => v.id === order.assigned_vehicle)?.vehicle_number || order.assigned_vehicle}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {order.status === 'pending' && !order.assigned_vehicle ? (
                          <Select onValueChange={(value) => handleAssignVehicle(order.id, value)}>
                            <SelectTrigger className="w-40">
                              <SelectValue placeholder="Assign" />
                            </SelectTrigger>
                            <SelectContent>
                              {fleet
                                .filter(v => v.status === 'available')
                                .map((vehicle) => (
                                  <SelectItem key={vehicle.id} value={vehicle.id}>
                                    {vehicle.vehicle_number}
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
            )}
          </CardContent>
        </Card>

        {/* Edit Order Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Manage Order {editingOrder?.id?.slice(0, 8)}...</DialogTitle>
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
                      {editingOrder?.assigned_vehicle 
                        ? fleet.find(v => v.id === editingOrder.assigned_vehicle)?.vehicle_number 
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
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {newStatus && (
                  <p className="text-xs text-gray-500 mt-2">
                    {ORDER_STATUSES.find(s => s.value === newStatus)?.description}
                  </p>
                )}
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
                    <SelectItem value="unassigned">No vehicle (unassign)</SelectItem>
                    {fleet.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.vehicle_number} - {vehicle.status}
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
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isUpdating}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateOrder} 
                className="bg-orange-600 hover:bg-orange-700"
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  'Update Order'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;
