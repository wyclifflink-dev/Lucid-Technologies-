import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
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
  DialogFooter,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from '../hooks/use-toast';
import { fleetAPI, driverHistoryAPI } from '../services/api';
import { 
  Plus, Edit, Trash2, RefreshCw, Loader2, User, Phone, Truck, 
  History, Clock, ArrowRight, UserCheck, UserMinus, UserPlus 
} from 'lucide-react';

const AdminFleet = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [fleet, setFleet] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [recentHistoryDialogOpen, setRecentHistoryDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  
  // History state
  const [vehicleHistory, setVehicleHistory] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [historyStats, setHistoryStats] = useState(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    vehicle_number: '',
    type: '',
    driver: '',
    driver_phone: '',
    co_driver: '',
    co_driver_phone: '',
    capacity: '',
    location: 'Nairobi Warehouse',
    status: 'available'
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchFleet();
      fetchHistoryStats();
    }
  }, [user]);

  const fetchFleet = async () => {
    setIsLoading(true);
    try {
      const data = await fleetAPI.getAll();
      setFleet(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load fleet data: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchHistoryStats = async () => {
    try {
      const stats = await driverHistoryAPI.getStats();
      setHistoryStats(stats);
    } catch (error) {
      console.error('Failed to load history stats:', error);
    }
  };

  const fetchVehicleHistory = async (vehicleId) => {
    setIsLoadingHistory(true);
    try {
      const history = await driverHistoryAPI.getVehicleHistory(vehicleId);
      setVehicleHistory(history);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load history: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const fetchRecentHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const history = await driverHistoryAPI.getRecent(30);
      setRecentHistory(history);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load recent history: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const resetForm = () => {
    setFormData({
      vehicle_number: '',
      type: '',
      driver: '',
      driver_phone: '',
      co_driver: '',
      co_driver_phone: '',
      capacity: '',
      location: 'Nairobi Warehouse',
      status: 'available'
    });
  };

  const handleAddVehicle = async () => {
    if (!formData.vehicle_number || !formData.type || !formData.driver || !formData.capacity) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setIsSaving(true);
    try {
      await fleetAPI.create({
        vehicle_number: formData.vehicle_number,
        type: formData.type,
        driver: formData.driver,
        driver_phone: formData.driver_phone || null,
        co_driver: formData.co_driver || null,
        co_driver_phone: formData.co_driver_phone || null,
        capacity: formData.capacity,
        location: formData.location
      });

      toast({
        title: 'Vehicle Added',
        description: `${formData.vehicle_number} has been added to the fleet`
      });

      setAddDialogOpen(false);
      resetForm();
      fetchFleet();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add vehicle: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditClick = (vehicle) => {
    setSelectedVehicle(vehicle);
    setFormData({
      vehicle_number: vehicle.vehicle_number,
      type: vehicle.type,
      driver: vehicle.driver,
      driver_phone: vehicle.driver_phone || '',
      co_driver: vehicle.co_driver || '',
      co_driver_phone: vehicle.co_driver_phone || '',
      capacity: vehicle.capacity,
      location: vehicle.location,
      status: vehicle.status
    });
    setEditDialogOpen(true);
  };

  const handleHistoryClick = (vehicle) => {
    setSelectedVehicle(vehicle);
    fetchVehicleHistory(vehicle.id);
    setHistoryDialogOpen(true);
  };

  const handleRecentHistoryClick = () => {
    fetchRecentHistory();
    setRecentHistoryDialogOpen(true);
  };

  const handleUpdateVehicle = async () => {
    if (!formData.driver) {
      toast({
        title: 'Missing Information',
        description: 'Driver name is required',
        variant: 'destructive'
      });
      return;
    }

    setIsSaving(true);
    try {
      await fleetAPI.update(selectedVehicle.id, {
        vehicle_number: formData.vehicle_number,
        type: formData.type,
        driver: formData.driver,
        driver_phone: formData.driver_phone || null,
        co_driver: formData.co_driver || null,
        co_driver_phone: formData.co_driver_phone || null,
        capacity: formData.capacity,
        location: formData.location,
        status: formData.status
      });

      toast({
        title: 'Vehicle Updated',
        description: `${formData.vehicle_number} has been updated`
      });

      setEditDialogOpen(false);
      setSelectedVehicle(null);
      resetForm();
      fetchFleet();
      fetchHistoryStats();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update vehicle: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (vehicle) => {
    setSelectedVehicle(vehicle);
    setDeleteDialogOpen(true);
  };

  const handleDeleteVehicle = async () => {
    setIsSaving(true);
    try {
      await fleetAPI.delete(selectedVehicle.id);

      toast({
        title: 'Vehicle Removed',
        description: `${selectedVehicle.vehicle_number} has been removed from the fleet`
      });

      setDeleteDialogOpen(false);
      setSelectedVehicle(null);
      fetchFleet();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete vehicle: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusStyles = {
      'available': 'bg-green-100 text-green-800 border-green-300',
      'in-transit': 'bg-blue-100 text-blue-800 border-blue-300',
      'maintenance': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'out-of-service': 'bg-red-100 text-red-800 border-red-300'
    };
    return statusStyles[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getChangeTypeInfo = (changeType) => {
    const types = {
      'driver_assigned': { label: 'Driver Assigned', icon: UserPlus, color: 'text-green-600 bg-green-100' },
      'driver_changed': { label: 'Driver Changed', icon: UserCheck, color: 'text-blue-600 bg-blue-100' },
      'co_driver_assigned': { label: 'Co-Driver Assigned', icon: UserPlus, color: 'text-green-600 bg-green-100' },
      'co_driver_changed': { label: 'Co-Driver Changed', icon: UserCheck, color: 'text-blue-600 bg-blue-100' },
      'co_driver_removed': { label: 'Co-Driver Removed', icon: UserMinus, color: 'text-red-600 bg-red-100' }
    };
    return types[changeType] || { label: changeType, icon: History, color: 'text-gray-600 bg-gray-100' };
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading || isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto" />
            <p className="mt-4 text-gray-600">Loading fleet...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Fleet Management</h1>
            <p className="text-gray-600">Manage delivery vehicles, drivers, and co-drivers</p>
          </div>
          
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={handleRecentHistoryClick}
              className="gap-2"
            >
              <History className="h-4 w-4" />
              Driver History
            </Button>
            <Button variant="outline" onClick={fetchFleet} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button 
              className="bg-orange-600 hover:bg-orange-700 gap-2"
              onClick={() => { resetForm(); setAddDialogOpen(true); }}
            >
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Button>
          </div>
        </div>

        {/* Fleet Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Vehicles</p>
                  <p className="text-2xl font-bold">{fleet.length}</p>
                </div>
                <Truck className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Available</p>
                  <p className="text-2xl font-bold text-green-600">
                    {fleet.filter(v => v.status === 'available').length}
                  </p>
                </div>
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <div className="h-3 w-3 rounded-full bg-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">In Transit</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {fleet.filter(v => v.status === 'in-transit').length}
                  </p>
                </div>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <div className="h-3 w-3 rounded-full bg-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Maintenance</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {fleet.filter(v => v.status === 'maintenance').length}
                  </p>
                </div>
                <div className="h-8 w-8 rounded-full bg-yellow-100 flex items-center justify-center">
                  <div className="h-3 w-3 rounded-full bg-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Driver Changes</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {historyStats?.total_changes || 0}
                  </p>
                </div>
                <History className="h-8 w-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Fleet Vehicles ({fleet.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {fleet.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No vehicles in fleet. Add your first vehicle to get started.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead>Co-Driver/Conductor</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fleet.map((vehicle) => (
                    <TableRow key={vehicle.id}>
                      <TableCell className="font-medium">{vehicle.vehicle_number}</TableCell>
                      <TableCell>{vehicle.type}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="font-medium">{vehicle.driver}</p>
                            {vehicle.driver_phone && (
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {vehicle.driver_phone}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {vehicle.co_driver ? (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-gray-400" />
                            <div>
                              <p className="font-medium">{vehicle.co_driver}</p>
                              {vehicle.co_driver_phone && (
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {vehicle.co_driver_phone}
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">Not assigned</span>
                        )}
                      </TableCell>
                      <TableCell>{vehicle.capacity}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusBadge(vehicle.status)}>
                          {vehicle.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[150px] truncate">{vehicle.location}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleHistoryClick(vehicle)}
                            className="gap-1"
                            title="View driver history"
                          >
                            <History className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleEditClick(vehicle)}
                            className="gap-1"
                          >
                            <Edit className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDeleteClick(vehicle)}
                            className="gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={vehicle.current_order}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Vehicle Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Vehicle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="vehicle_number">Vehicle Number *</Label>
                  <Input
                    id="vehicle_number"
                    value={formData.vehicle_number}
                    onChange={(e) => setFormData({ ...formData, vehicle_number: e.target.value.toUpperCase() })}
                    placeholder="KCA 123A"
                  />
                </div>
                <div>
                  <Label>Vehicle Type *</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Motorcycle">Motorcycle</SelectItem>
                      <SelectItem value="Van">Van</SelectItem>
                      <SelectItem value="Mini-Truck">Mini-Truck</SelectItem>
                      <SelectItem value="Truck">Truck</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Driver Information
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="driver">Driver Name *</Label>
                    <Input
                      id="driver"
                      value={formData.driver}
                      onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                      placeholder="Enter driver name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="driver_phone">Driver Phone</Label>
                    <Input
                      id="driver_phone"
                      value={formData.driver_phone}
                      onChange={(e) => setFormData({ ...formData, driver_phone: e.target.value })}
                      placeholder="+254..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Co-Driver / Conductor (Optional)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="co_driver">Co-Driver Name</Label>
                    <Input
                      id="co_driver"
                      value={formData.co_driver}
                      onChange={(e) => setFormData({ ...formData, co_driver: e.target.value })}
                      placeholder="Enter co-driver name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="co_driver_phone">Co-Driver Phone</Label>
                    <Input
                      id="co_driver_phone"
                      value={formData.co_driver_phone}
                      onChange={(e) => setFormData({ ...formData, co_driver_phone: e.target.value })}
                      placeholder="+254..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="capacity">Capacity *</Label>
                    <Input
                      id="capacity"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                      placeholder="1000kg"
                    />
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Nairobi Warehouse"
                    />
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddVehicle} 
                className="bg-orange-600 hover:bg-orange-700"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  'Add Vehicle'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Vehicle Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit Vehicle - {selectedVehicle?.vehicle_number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit_vehicle_number">Vehicle Number</Label>
                  <Input
                    id="edit_vehicle_number"
                    value={formData.vehicle_number}
                    onChange={(e) => setFormData({ ...formData, vehicle_number: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <Label>Vehicle Type</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Motorcycle">Motorcycle</SelectItem>
                      <SelectItem value="Van">Van</SelectItem>
                      <SelectItem value="Mini-Truck">Mini-Truck</SelectItem>
                      <SelectItem value="Truck">Truck</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Driver Information
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit_driver">Driver Name *</Label>
                    <Input
                      id="edit_driver"
                      value={formData.driver}
                      onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit_driver_phone">Driver Phone</Label>
                    <Input
                      id="edit_driver_phone"
                      value={formData.driver_phone}
                      onChange={(e) => setFormData({ ...formData, driver_phone: e.target.value })}
                      placeholder="+254..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Co-Driver / Conductor
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit_co_driver">Co-Driver Name</Label>
                    <Input
                      id="edit_co_driver"
                      value={formData.co_driver}
                      onChange={(e) => setFormData({ ...formData, co_driver: e.target.value })}
                      placeholder="Enter co-driver name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit_co_driver_phone">Co-Driver Phone</Label>
                    <Input
                      id="edit_co_driver_phone"
                      value={formData.co_driver_phone}
                      onChange={(e) => setFormData({ ...formData, co_driver_phone: e.target.value })}
                      placeholder="+254..."
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="edit_capacity">Capacity</Label>
                    <Input
                      id="edit_capacity"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit_location">Location</Label>
                    <Input
                      id="edit_location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select 
                      value={formData.status} 
                      onValueChange={(value) => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="in-transit">In Transit</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="out-of-service">Out of Service</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateVehicle} 
                className="bg-orange-600 hover:bg-orange-700"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Vehicle History Dialog */}
        <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Driver History - {selectedVehicle?.vehicle_number}
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                </div>
              ) : vehicleHistory.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <History className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                  <p>No driver changes recorded for this vehicle yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {vehicleHistory.map((record, index) => {
                    const typeInfo = getChangeTypeInfo(record.change_type);
                    const Icon = typeInfo.icon;
                    
                    return (
                      <div 
                        key={record.id} 
                        className="border rounded-lg p-4 relative"
                      >
                        {index < vehicleHistory.length - 1 && (
                          <div className="absolute left-8 top-16 w-0.5 h-8 bg-gray-200" />
                        )}
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-full ${typeInfo.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className={typeInfo.color}>
                                {typeInfo.label}
                              </Badge>
                              <span className="text-sm text-gray-500 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDate(record.created_at)}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-sm">
                              <span className="text-gray-600">
                                {record.previous_driver || 'None'}
                              </span>
                              <ArrowRight className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-gray-900">
                                {record.new_driver || 'None'}
                              </span>
                            </div>
                            {record.new_driver_phone && (
                              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {record.new_driver_phone}
                              </p>
                            )}
                            <p className="text-xs text-gray-400 mt-2">
                              Changed by: {record.changed_by_name}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Recent History Dialog */}
        <Dialog open={recentHistoryDialogOpen} onOpenChange={setRecentHistoryDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Recent Driver Assignment Changes
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                </div>
              ) : recentHistory.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <History className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                  <p>No driver changes have been recorded yet.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date/Time</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Change Type</TableHead>
                      <TableHead>Previous</TableHead>
                      <TableHead>New</TableHead>
                      <TableHead>Changed By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentHistory.map((record) => {
                      const typeInfo = getChangeTypeInfo(record.change_type);
                      
                      return (
                        <TableRow key={record.id}>
                          <TableCell className="text-sm">
                            {formatDate(record.created_at)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {record.vehicle_number}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-xs ${typeInfo.color}`}>
                              {typeInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {record.previous_driver || '-'}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {record.new_driver || '-'}
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {record.changed_by_name}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Vehicle</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-gray-600">
                Are you sure you want to remove <strong>{selectedVehicle?.vehicle_number}</strong> from the fleet?
              </p>
              <p className="text-sm text-gray-500 mt-2">
                This action cannot be undone.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleDeleteVehicle}
                variant="destructive"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Vehicle'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminFleet;
