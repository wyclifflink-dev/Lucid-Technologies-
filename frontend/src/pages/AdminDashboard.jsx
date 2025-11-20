import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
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
  const { user } = useAuth();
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
    if (!user || user.role !== 'admin') {
      navigate('/login');
    }
  }, [user, navigate]);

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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Manage EPH Platform</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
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

        {/* Tabs */}
        <Tabs defaultValue="businesses" className="space-y-6">
          <TabsList>
            <TabsTrigger value="businesses">Businesses</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="fleet">Fleet Management</TabsTrigger>
            <TabsTrigger value="warehouses">Warehouses</TabsTrigger>
          </TabsList>

          {/* Businesses Tab */}
          <TabsContent value="businesses">
            <Card>
              <CardHeader>
                <CardTitle>Business Management</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Industry</TableHead>
                      <TableHead>Shipping Model</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {businesses.map((business) => (
                      <TableRow key={business.id}>
                        <TableCell className="font-medium">{business.name}</TableCell>
                        <TableCell>{business.email}</TableCell>
                        <TableCell>{business.industry}</TableCell>
                        <TableCell className="capitalize">{business.shippingModel}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              business.status === 'approved'
                                ? 'default'
                                : business.status === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {business.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {business.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleApproveBusiness(business.id)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleRejectBusiness(business.id)}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle>Order Management</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Shipping</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assign Vehicle</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id}</TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell>KSh {order.total.toLocaleString()}</TableCell>
                        <TableCell className="capitalize">{order.shippingPriority}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              order.status === 'delivered'
                                ? 'default'
                                : order.status === 'shipped'
                                ? 'secondary'
                                : 'outline'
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
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Fleet Management Tab */}
          <TabsContent value="fleet" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Fleet Management</h2>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-orange-600 hover:bg-orange-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Vehicle
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Vehicle</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="vehicleNumber">Vehicle Number *</Label>
                      <Input
                        id="vehicleNumber"
                        value={newVehicle.vehicleNumber}
                        onChange={(e) => setNewVehicle({ ...newVehicle, vehicleNumber: e.target.value })}
                        placeholder="KCA 123A"
                      />
                    </div>
                    <div>
                      <Label>Vehicle Type *</Label>
                      <Select value={newVehicle.type} onValueChange={(value) => setNewVehicle({ ...newVehicle, type: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Motorcycle">Motorcycle</SelectItem>
                          <SelectItem value="Van">Van</SelectItem>
                          <SelectItem value="Truck">Truck</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="driver">Driver Name *</Label>
                      <Input
                        id="driver"
                        value={newVehicle.driver}
                        onChange={(e) => setNewVehicle({ ...newVehicle, driver: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="capacity">Capacity *</Label>
                      <Input
                        id="capacity"
                        value={newVehicle.capacity}
                        onChange={(e) => setNewVehicle({ ...newVehicle, capacity: e.target.value })}
                        placeholder="1000kg"
                      />
                    </div>
                    <Button onClick={handleAddVehicle} className="w-full bg-orange-600 hover:bg-orange-700">
                      Add Vehicle
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vehicle Number</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Driver</TableHead>
                      <TableHead>Capacity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Current Order</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fleet.map((vehicle) => (
                      <TableRow key={vehicle.id}>
                        <TableCell className="font-medium">{vehicle.vehicleNumber}</TableCell>
                        <TableCell>{vehicle.type}</TableCell>
                        <TableCell>{vehicle.driver}</TableCell>
                        <TableCell>{vehicle.capacity}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              vehicle.status === 'available'
                                ? 'default'
                                : vehicle.status === 'in-transit'
                                ? 'secondary'
                                : 'outline'
                            }
                          >
                            {vehicle.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{vehicle.location}</TableCell>
                        <TableCell>{vehicle.currentOrder || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Warehouses Tab */}
          <TabsContent value="warehouses">
            <Card>
              <CardHeader>
                <CardTitle>Warehouse Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {warehouses.map((warehouse) => (
                    <Card key={warehouse.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                            <Warehouse className="h-6 w-6 text-orange-600" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-lg mb-2">{warehouse.name}</h3>
                            <p className="text-sm text-gray-600 mb-4">{warehouse.location}</p>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Capacity:</span>
                                <span className="font-medium">{warehouse.capacity}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Current Stock:</span>
                                <span className="font-medium">{warehouse.currentStock} items</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Businesses:</span>
                                <span className="font-medium">{warehouse.businesses.length}</span>
                              </div>
                            </div>
                            <div className="mt-4">
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-orange-600 h-2 rounded-full"
                                  style={{
                                    width: `${(warehouse.currentStock / parseInt(warehouse.capacity)) * 100}%`
                                  }}
                                />
                              </div>
                              <p className="text-xs text-gray-600 mt-1">
                                {((warehouse.currentStock / parseInt(warehouse.capacity)) * 100).toFixed(1)}% utilized
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
