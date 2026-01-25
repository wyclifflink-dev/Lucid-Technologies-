import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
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
import { warehousesAPI, warehouseInventoryAPI } from '../services/api';
import { 
  Plus, RefreshCw, Loader2, Package, ArrowDownToLine, ArrowUpFromLine,
  MapPin, Search, Grid3X3, Warehouse, CheckCircle, Clock, Truck, XCircle,
  Edit, Eye
} from 'lucide-react';

const WarehouseInventory = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('inventory');
  
  // Data states
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [items, setItems] = useState([]);
  const [inboundMovements, setInboundMovements] = useState([]);
  const [outboundMovements, setOutboundMovements] = useState([]);
  const [inventoryStats, setInventoryStats] = useState(null);
  const [warehouseLocations, setWarehouseLocations] = useState(null);
  
  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dialog states
  const [inboundDialogOpen, setInboundDialogOpen] = useState(false);
  const [outboundDialogOpen, setOutboundDialogOpen] = useState(false);
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [relocateDialogOpen, setRelocateDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Form states
  const [inboundForm, setInboundForm] = useState({
    source: '',
    reference_number: '',
    items: [{ item_number: '', product_name: '', quantity: 1, aisle: 'A', rack: '01', bin: '001', level: '1' }],
    notes: ''
  });
  
  const [outboundForm, setOutboundForm] = useState({
    destination: '',
    order_id: '',
    reference_number: '',
    items: [{ item_number: '', product_name: '', quantity: 1 }],
    notes: ''
  });
  
  const [itemForm, setItemForm] = useState({
    item_number: '',
    product_name: '',
    quantity: 1,
    aisle: 'A',
    rack: '01',
    bin: '001',
    level: '1'
  });

  const [relocateForm, setRelocateForm] = useState({
    aisle: '',
    rack: '',
    bin: '',
    level: ''
  });

  // Mock locations for dropdowns
  const mockLocations = [
    'Nairobi Sorting Centre',
    'KPCU Distribution Centre',
    'Afya Centre Hub',
    'Haile Selassie Warehouse',
    'Mombasa Warehouse',
    'Kisumu Distribution Centre',
    'Kisii Fulfilment Centre',
    'Supplier - TechHub Kenya',
    'Supplier - Fashion Boutique',
    'Customer Pickup',
    'Returns Processing'
  ];

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchWarehouses();
    }
  }, [user]);

  useEffect(() => {
    if (selectedWarehouse) {
      fetchWarehouseData();
    }
  }, [selectedWarehouse, activeTab]);

  const fetchWarehouses = async () => {
    try {
      const data = await warehousesAPI.getAll();
      setWarehouses(data);
      if (data.length > 0 && !selectedWarehouse) {
        setSelectedWarehouse(data[0]);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load warehouses: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchWarehouseData = async () => {
    if (!selectedWarehouse) return;
    
    setIsLoading(true);
    try {
      const [itemsData, inboundData, outboundData, statsData] = await Promise.all([
        warehouseInventoryAPI.getItems({ warehouse_id: selectedWarehouse.id }),
        warehouseInventoryAPI.getInbound({ warehouse_id: selectedWarehouse.id }),
        warehouseInventoryAPI.getOutbound({ warehouse_id: selectedWarehouse.id }),
        warehouseInventoryAPI.getStats(selectedWarehouse.id)
      ]);
      
      setItems(itemsData);
      setInboundMovements(inboundData);
      setOutboundMovements(outboundData);
      setInventoryStats(statsData);
    } catch (error) {
      console.error('Error fetching warehouse data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLocations = async () => {
    if (!selectedWarehouse) return;
    try {
      const data = await warehouseInventoryAPI.getLocations(selectedWarehouse.id);
      setWarehouseLocations(data);
      setLocationDialogOpen(true);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load locations: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const handleCreateInbound = async () => {
    if (!inboundForm.source || inboundForm.items.length === 0) {
      toast({ title: 'Error', description: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    try {
      await warehouseInventoryAPI.createInbound({
        warehouse_id: selectedWarehouse.id,
        source: inboundForm.source,
        reference_number: inboundForm.reference_number,
        items: inboundForm.items.filter(i => i.product_name),
        notes: inboundForm.notes
      });

      toast({ title: 'Success', description: 'Inbound receipt created' });
      setInboundDialogOpen(false);
      resetInboundForm();
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleProcessInbound = async (movementId) => {
    try {
      const result = await warehouseInventoryAPI.processInbound(movementId);
      toast({ title: 'Success', description: result.message });
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleCreateOutbound = async () => {
    if (!outboundForm.destination || outboundForm.items.length === 0) {
      toast({ title: 'Error', description: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    try {
      await warehouseInventoryAPI.createOutbound({
        warehouse_id: selectedWarehouse.id,
        destination: outboundForm.destination,
        order_id: outboundForm.order_id || null,
        reference_number: outboundForm.reference_number,
        items: outboundForm.items.filter(i => i.item_number || i.product_name),
        notes: outboundForm.notes
      });

      toast({ title: 'Success', description: 'Outbound order created' });
      setOutboundDialogOpen(false);
      resetOutboundForm();
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickOutbound = async (movementId) => {
    try {
      await warehouseInventoryAPI.pickOutbound(movementId);
      toast({ title: 'Success', description: 'Items picked successfully' });
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleShipOutbound = async (movementId) => {
    try {
      await warehouseInventoryAPI.shipOutbound(movementId);
      toast({ title: 'Success', description: 'Items shipped successfully' });
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleAddItem = async () => {
    if (!itemForm.product_name) {
      toast({ title: 'Error', description: 'Product name is required', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    try {
      await warehouseInventoryAPI.createItem({
        warehouse_id: selectedWarehouse.id,
        item_number: itemForm.item_number || null,
        product_name: itemForm.product_name,
        quantity: itemForm.quantity,
        aisle: itemForm.aisle,
        rack: itemForm.rack,
        bin: itemForm.bin,
        level: itemForm.level
      });

      toast({ title: 'Success', description: 'Item added to inventory' });
      setAddItemDialogOpen(false);
      resetItemForm();
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRelocateItem = async () => {
    if (!selectedItem) return;

    setIsSaving(true);
    try {
      await warehouseInventoryAPI.updateItem(selectedItem.id, {
        aisle: relocateForm.aisle,
        rack: relocateForm.rack,
        bin: relocateForm.bin,
        level: relocateForm.level
      });

      toast({ title: 'Success', description: 'Item relocated successfully' });
      setRelocateDialogOpen(false);
      setSelectedItem(null);
      fetchWarehouseData();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const openRelocateDialog = (item) => {
    setSelectedItem(item);
    setRelocateForm({
      aisle: item.aisle,
      rack: item.rack,
      bin: item.bin,
      level: item.level || ''
    });
    setRelocateDialogOpen(true);
  };

  const resetInboundForm = () => {
    setInboundForm({
      source: '',
      reference_number: '',
      items: [{ item_number: '', product_name: '', quantity: 1, aisle: 'A', rack: '01', bin: '001', level: '1' }],
      notes: ''
    });
  };

  const resetOutboundForm = () => {
    setOutboundForm({
      destination: '',
      order_id: '',
      reference_number: '',
      items: [{ item_number: '', product_name: '', quantity: 1 }],
      notes: ''
    });
  };

  const resetItemForm = () => {
    setItemForm({
      item_number: '',
      product_name: '',
      quantity: 1,
      aisle: 'A',
      rack: '01',
      bin: '001',
      level: '1'
    });
  };

  const addInboundItem = () => {
    setInboundForm({
      ...inboundForm,
      items: [...inboundForm.items, { item_number: '', product_name: '', quantity: 1, aisle: 'A', rack: '01', bin: '001', level: '1' }]
    });
  };

  const addOutboundItem = () => {
    setOutboundForm({
      ...outboundForm,
      items: [...outboundForm.items, { item_number: '', product_name: '', quantity: 1 }]
    });
  };

  const updateInboundItem = (index, field, value) => {
    const newItems = [...inboundForm.items];
    newItems[index][field] = value;
    setInboundForm({ ...inboundForm, items: newItems });
  };

  const updateOutboundItem = (index, field, value) => {
    const newItems = [...outboundForm.items];
    newItems[index][field] = value;
    setOutboundForm({ ...outboundForm, items: newItems });
  };

  const getStatusBadge = (status) => {
    const styles = {
      'in_storage': 'bg-green-100 text-green-800 border-green-300',
      'reserved': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'picked': 'bg-blue-100 text-blue-800 border-blue-300',
      'shipped': 'bg-purple-100 text-purple-800 border-purple-300',
      'pending': 'bg-gray-100 text-gray-800 border-gray-300',
      'processing': 'bg-blue-100 text-blue-800 border-blue-300',
      'completed': 'bg-green-100 text-green-800 border-green-300',
      'cancelled': 'bg-red-100 text-red-800 border-red-300'
    };
    return styles[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-KE', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const filteredItems = items.filter(item =>
    item.item_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.location_code?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading || (isLoading && !selectedWarehouse)) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-orange-600" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse Inventory</h1>
            <p className="text-gray-600">Manage inventory, inbound receipts, and outbound shipments</p>
          </div>
          <div className="flex gap-3">
            <Select 
              value={selectedWarehouse?.id || ''} 
              onValueChange={(id) => setSelectedWarehouse(warehouses.find(w => w.id === id))}
            >
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select warehouse" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((wh) => (
                  <SelectItem key={wh.id} value={wh.id}>
                    {wh.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchWarehouseData} className="gap-2">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {inventoryStats && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">In Storage</p>
                    <p className="text-2xl font-bold text-green-600">
                      {inventoryStats.items_by_status?.in_storage?.count || 0}
                    </p>
                  </div>
                  <Package className="h-8 w-8 text-green-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Reserved</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {inventoryStats.items_by_status?.reserved?.count || 0}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pending Inbound</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {inventoryStats.pending_inbound || 0}
                    </p>
                  </div>
                  <ArrowDownToLine className="h-8 w-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pending Outbound</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {inventoryStats.pending_outbound || 0}
                    </p>
                  </div>
                  <ArrowUpFromLine className="h-8 w-8 text-purple-400" />
                </div>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:shadow-md" onClick={fetchLocations}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">View Aisles</p>
                    <p className="text-2xl font-bold text-gray-600">
                      {selectedWarehouse?.aisles?.length || 0}
                    </p>
                  </div>
                  <Grid3X3 className="h-8 w-8 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="inventory" className="gap-2">
                <Package className="h-4 w-4" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="inbound" className="gap-2">
                <ArrowDownToLine className="h-4 w-4" />
                Inbound
              </TabsTrigger>
              <TabsTrigger value="outbound" className="gap-2">
                <ArrowUpFromLine className="h-4 w-4" />
                Outbound
              </TabsTrigger>
            </TabsList>
            
            <div className="flex gap-2">
              {activeTab === 'inventory' && (
                <Button onClick={() => setAddItemDialogOpen(true)} className="bg-orange-600 hover:bg-orange-700 gap-2">
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              )}
              {activeTab === 'inbound' && (
                <Button onClick={() => setInboundDialogOpen(true)} className="bg-green-600 hover:bg-green-700 gap-2">
                  <ArrowDownToLine className="h-4 w-4" />
                  New Inbound
                </Button>
              )}
              {activeTab === 'outbound' && (
                <Button onClick={() => setOutboundDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700 gap-2">
                  <ArrowUpFromLine className="h-4 w-4" />
                  New Outbound
                </Button>
              )}
            </div>
          </div>

          {/* Inventory Tab */}
          <TabsContent value="inventory">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Inventory Items ({filteredItems.length})</CardTitle>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search by item #, name, location..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p>No items in inventory</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item Number</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Location (Aisle-Rack-Bin)</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Received</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-mono text-sm">{item.item_number}</TableCell>
                          <TableCell className="font-medium">{item.product_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono">
                              {item.location_code}
                            </Badge>
                          </TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusBadge(item.status)}>
                              {item.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{formatDate(item.received_at)}</TableCell>
                          <TableCell>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => openRelocateDialog(item)}
                              className="gap-1"
                            >
                              <MapPin className="h-3 w-3" />
                              Relocate
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inbound Tab */}
          <TabsContent value="inbound">
            <Card>
              <CardHeader>
                <CardTitle>Inbound Receipts ({inboundMovements.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {inboundMovements.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ArrowDownToLine className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p>No inbound receipts</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reference</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inboundMovements.map((movement) => (
                        <TableRow key={movement.id}>
                          <TableCell className="font-mono text-sm">{movement.reference_number}</TableCell>
                          <TableCell>{movement.source}</TableCell>
                          <TableCell>{movement.total_items} items</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusBadge(movement.status)}>
                              {movement.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{formatDate(movement.created_at)}</TableCell>
                          <TableCell className="text-sm">{movement.created_by_name}</TableCell>
                          <TableCell>
                            {movement.status === 'pending' && (
                              <Button 
                                size="sm" 
                                onClick={() => handleProcessInbound(movement.id)}
                                className="bg-green-600 hover:bg-green-700 gap-1"
                              >
                                <CheckCircle className="h-3 w-3" />
                                Process
                              </Button>
                            )}
                            {movement.status === 'completed' && (
                              <span className="text-green-600 text-sm flex items-center gap-1">
                                <CheckCircle className="h-4 w-4" />
                                Processed
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Outbound Tab */}
          <TabsContent value="outbound">
            <Card>
              <CardHeader>
                <CardTitle>Outbound Orders ({outboundMovements.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {outboundMovements.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ArrowUpFromLine className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p>No outbound orders</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reference</TableHead>
                        <TableHead>Destination</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {outboundMovements.map((movement) => (
                        <TableRow key={movement.id}>
                          <TableCell className="font-mono text-sm">{movement.reference_number}</TableCell>
                          <TableCell>{movement.destination}</TableCell>
                          <TableCell>{movement.total_items} items</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusBadge(movement.status)}>
                              {movement.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{formatDate(movement.created_at)}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {movement.status === 'pending' && (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => handlePickOutbound(movement.id)}
                                  className="gap-1"
                                >
                                  <Package className="h-3 w-3" />
                                  Pick
                                </Button>
                              )}
                              {movement.status === 'processing' && (
                                <Button 
                                  size="sm"
                                  onClick={() => handleShipOutbound(movement.id)}
                                  className="bg-blue-600 hover:bg-blue-700 gap-1"
                                >
                                  <Truck className="h-3 w-3" />
                                  Ship
                                </Button>
                              )}
                              {movement.status === 'completed' && (
                                <span className="text-green-600 text-sm flex items-center gap-1">
                                  <CheckCircle className="h-4 w-4" />
                                  Shipped
                                </span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Inbound Dialog */}
        <Dialog open={inboundDialogOpen} onOpenChange={setInboundDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ArrowDownToLine className="h-5 w-5 text-green-600" />
                Create Inbound Receipt - {selectedWarehouse?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Source Location *</Label>
                  <Select value={inboundForm.source} onValueChange={(v) => setInboundForm({ ...inboundForm, source: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockLocations.map((loc) => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Reference Number</Label>
                  <Input
                    value={inboundForm.reference_number}
                    onChange={(e) => setInboundForm({ ...inboundForm, reference_number: e.target.value })}
                    placeholder="PO-12345"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Items</Label>
                  <Button size="sm" variant="outline" onClick={addInboundItem}>
                    <Plus className="h-4 w-4 mr-1" /> Add Item
                  </Button>
                </div>
                
                {inboundForm.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-7 gap-2 mb-2 p-3 bg-gray-50 rounded">
                    <div className="col-span-2">
                      <Input
                        placeholder="Product name *"
                        value={item.product_name}
                        onChange={(e) => updateInboundItem(idx, 'product_name', e.target.value)}
                      />
                    </div>
                    <Input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateInboundItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                    />
                    <Input
                      placeholder="Aisle"
                      value={item.aisle}
                      onChange={(e) => updateInboundItem(idx, 'aisle', e.target.value.toUpperCase())}
                    />
                    <Input
                      placeholder="Rack"
                      value={item.rack}
                      onChange={(e) => updateInboundItem(idx, 'rack', e.target.value)}
                    />
                    <Input
                      placeholder="Bin"
                      value={item.bin}
                      onChange={(e) => updateInboundItem(idx, 'bin', e.target.value)}
                    />
                    <Input
                      placeholder="Level"
                      value={item.level}
                      onChange={(e) => updateInboundItem(idx, 'level', e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <div>
                <Label>Notes</Label>
                <Input
                  value={inboundForm.notes}
                  onChange={(e) => setInboundForm({ ...inboundForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setInboundDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateInbound} className="bg-green-600 hover:bg-green-700" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Create Receipt
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Outbound Dialog */}
        <Dialog open={outboundDialogOpen} onOpenChange={setOutboundDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ArrowUpFromLine className="h-5 w-5 text-blue-600" />
                Create Outbound Order - {selectedWarehouse?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Destination *</Label>
                  <Select value={outboundForm.destination} onValueChange={(v) => setOutboundForm({ ...outboundForm, destination: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockLocations.map((loc) => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Reference Number</Label>
                  <Input
                    value={outboundForm.reference_number}
                    onChange={(e) => setOutboundForm({ ...outboundForm, reference_number: e.target.value })}
                    placeholder="SO-12345"
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-semibold">Items to Pick</Label>
                  <Button size="sm" variant="outline" onClick={addOutboundItem}>
                    <Plus className="h-4 w-4 mr-1" /> Add Item
                  </Button>
                </div>
                
                {outboundForm.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2 mb-2 p-3 bg-gray-50 rounded">
                    <Input
                      placeholder="Item number"
                      value={item.item_number}
                      onChange={(e) => updateOutboundItem(idx, 'item_number', e.target.value.toUpperCase())}
                    />
                    <Input
                      placeholder="Product name"
                      value={item.product_name}
                      onChange={(e) => updateOutboundItem(idx, 'product_name', e.target.value)}
                    />
                    <Input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateOutboundItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                    />
                  </div>
                ))}
              </div>

              <div>
                <Label>Notes</Label>
                <Input
                  value={outboundForm.notes}
                  onChange={(e) => setOutboundForm({ ...outboundForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOutboundDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateOutbound} className="bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Create Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Item Dialog */}
        <Dialog open={addItemDialogOpen} onOpenChange={setAddItemDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Item to Inventory</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Product Name *</Label>
                <Input
                  value={itemForm.product_name}
                  onChange={(e) => setItemForm({ ...itemForm, product_name: e.target.value })}
                  placeholder="Enter product name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Item Number (auto-generated if empty)</Label>
                  <Input
                    value={itemForm.item_number}
                    onChange={(e) => setItemForm({ ...itemForm, item_number: e.target.value.toUpperCase() })}
                    placeholder="ITM-XXXXXXXX"
                  />
                </div>
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <Label>Aisle</Label>
                  <Input
                    value={itemForm.aisle}
                    onChange={(e) => setItemForm({ ...itemForm, aisle: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <Label>Rack</Label>
                  <Input
                    value={itemForm.rack}
                    onChange={(e) => setItemForm({ ...itemForm, rack: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Bin</Label>
                  <Input
                    value={itemForm.bin}
                    onChange={(e) => setItemForm({ ...itemForm, bin: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Level</Label>
                  <Input
                    value={itemForm.level}
                    onChange={(e) => setItemForm({ ...itemForm, level: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddItemDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddItem} className="bg-orange-600 hover:bg-orange-700" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Add Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Relocate Item Dialog */}
        <Dialog open={relocateDialogOpen} onOpenChange={setRelocateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Relocate Item - {selectedItem?.item_number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="bg-gray-50 p-3 rounded">
                <p className="text-sm text-gray-600">Current Location:</p>
                <p className="font-mono font-medium">{selectedItem?.location_code}</p>
              </div>
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <Label>Aisle</Label>
                  <Input
                    value={relocateForm.aisle}
                    onChange={(e) => setRelocateForm({ ...relocateForm, aisle: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <Label>Rack</Label>
                  <Input
                    value={relocateForm.rack}
                    onChange={(e) => setRelocateForm({ ...relocateForm, rack: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Bin</Label>
                  <Input
                    value={relocateForm.bin}
                    onChange={(e) => setRelocateForm({ ...relocateForm, bin: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Level</Label>
                  <Input
                    value={relocateForm.level}
                    onChange={(e) => setRelocateForm({ ...relocateForm, level: e.target.value })}
                  />
                </div>
              </div>
              <div className="bg-blue-50 p-3 rounded">
                <p className="text-sm text-blue-600">New Location:</p>
                <p className="font-mono font-medium">
                  {relocateForm.aisle}-{relocateForm.rack}-{relocateForm.bin}{relocateForm.level ? `-L${relocateForm.level}` : ''}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRelocateDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleRelocateItem} className="bg-orange-600 hover:bg-orange-700" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Relocate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Location Map Dialog */}
        <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Grid3X3 className="h-5 w-5" />
                Warehouse Layout - {selectedWarehouse?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              {selectedWarehouse?.aisles?.map((aisle) => (
                <Card key={aisle.aisle_id}>
                  <CardHeader className="py-3">
                    <CardTitle className="text-lg flex items-center justify-between">
                      <span>{aisle.name}</span>
                      <Badge variant="outline">
                        {aisle.rack_count} racks × {aisle.bins_per_rack} bins × {aisle.levels_per_rack} levels
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-2 text-sm">
                      <div className="bg-gray-100 p-2 rounded">
                        <p className="text-gray-500">Total Locations</p>
                        <p className="font-bold">{aisle.rack_count * aisle.bins_per_rack * aisle.levels_per_rack}</p>
                      </div>
                      <div className="bg-green-100 p-2 rounded">
                        <p className="text-green-700">Available</p>
                        <p className="font-bold text-green-800">
                          {warehouseLocations?.items_by_aisle?.[aisle.aisle_id] 
                            ? (aisle.rack_count * aisle.bins_per_rack * aisle.levels_per_rack) - (warehouseLocations.items_by_aisle[aisle.aisle_id]?.count || 0)
                            : aisle.rack_count * aisle.bins_per_rack * aisle.levels_per_rack}
                        </p>
                      </div>
                      <div className="bg-blue-100 p-2 rounded">
                        <p className="text-blue-700">Occupied</p>
                        <p className="font-bold text-blue-800">
                          {warehouseLocations?.items_by_aisle?.[aisle.aisle_id]?.count || 0}
                        </p>
                      </div>
                      <div className="bg-purple-100 p-2 rounded">
                        <p className="text-purple-700">Items Qty</p>
                        <p className="font-bold text-purple-800">
                          {warehouseLocations?.items_by_aisle?.[aisle.aisle_id]?.quantity || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {(!selectedWarehouse?.aisles || selectedWarehouse.aisles.length === 0) && (
                <div className="text-center py-8 text-gray-500">
                  <Warehouse className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                  <p>No aisle configuration defined</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default WarehouseInventory;
