import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { mockWarehouses } from '../mock';
import { Warehouse, Package, Grid3x3, Truck, Layers, Thermometer } from 'lucide-react';

const AdminWarehouses = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [warehouses, setWarehouses] = useState(mockWarehouses);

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

  const getUtilizationColor = (percentage) => {
    if (percentage >= 90) return 'bg-red-600';
    if (percentage >= 70) return 'bg-yellow-600';
    return 'bg-green-600';
  };

  const getUtilizationStatus = (percentage) => {
    if (percentage >= 90) return { color: 'red', status: 'Critical', icon: '⚠️' };
    if (percentage >= 70) return { color: 'yellow', status: 'Warning', icon: '⚡' };
    return { color: 'green', status: 'Good', icon: '✓' };
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse Management</h1>
          <p className="text-gray-600">Monitor warehouse capacity and space utilization</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Warehouses</p>
                  <p className="text-2xl font-bold">{warehouses.length}</p>
                </div>
                <Warehouse className="h-10 w-10 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Floor Space</p>
                  <p className="text-2xl font-bold">
                    {warehouses.reduce((sum, w) => sum + w.totalFloorSpace, 0).toLocaleString()} m²
                  </p>
                </div>
                <Grid3x3 className="h-10 w-10 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Rack Space</p>
                  <p className="text-2xl font-bold">
                    {warehouses.reduce((sum, w) => sum + w.totalRackSpace, 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">pallet positions</p>
                </div>
                <Layers className="h-10 w-10 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Loading Bays</p>
                  <p className="text-2xl font-bold">
                    {warehouses.reduce((sum, w) => sum + w.loadingBays, 0)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {warehouses.reduce((sum, w) => sum + w.activeLoadingBays, 0)} active
                  </p>
                </div>
                <Truck className="h-10 w-10 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Warehouse Details */}
        <div className="space-y-6">
          {warehouses.map((warehouse) => {
            const floorUtilization = (warehouse.usedFloorSpace / warehouse.totalFloorSpace) * 100;
            const rackUtilization = (warehouse.usedRackSpace / warehouse.totalRackSpace) * 100;
            const overallUtilization = (warehouse.currentStock / parseInt(warehouse.capacity)) * 100;
            const floorStatus = getUtilizationStatus(floorUtilization);
            const rackStatus = getUtilizationStatus(rackUtilization);

            return (
              <Card key={warehouse.id} className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-orange-50 to-white">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-orange-600 rounded-lg flex items-center justify-center">
                        <Warehouse className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">{warehouse.name}</h3>
                        <p className="text-sm text-gray-600 font-normal">{warehouse.location}</p>
                      </div>
                    </CardTitle>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Overall Utilization</p>
                      <p className="text-3xl font-bold text-orange-600">
                        {overallUtilization.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-6">
                  <Tabs defaultValue="space" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="space">Space Utilization</TabsTrigger>
                      <TabsTrigger value="zones">Storage Zones</TabsTrigger>
                      <TabsTrigger value="operations">Operations</TabsTrigger>
                    </TabsList>

                    {/* Space Utilization Tab */}
                    <TabsContent value="space" className="space-y-6 mt-6">
                      {/* Floor Space */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Grid3x3 className="h-5 w-5 text-blue-600" />
                            <h4 className="font-semibold text-gray-900">Floor Space</h4>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium bg-${floorStatus.color}-100 text-${floorStatus.color}-800`}>
                            {floorStatus.icon} {floorStatus.status}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className="text-xs text-gray-600">Total</p>
                            <p className="text-lg font-bold text-gray-900">
                              {warehouse.totalFloorSpace.toLocaleString()} m²
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600">Used</p>
                            <p className="text-lg font-bold text-blue-600">
                              {warehouse.usedFloorSpace.toLocaleString()} m²
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600">Available</p>
                            <p className="text-lg font-bold text-green-600">
                              {(warehouse.totalFloorSpace - warehouse.usedFloorSpace).toLocaleString()} m²
                            </p>
                          </div>
                        </div>

                        <div className="w-full bg-gray-200 rounded-full h-4">
                          <div
                            className={`${getUtilizationColor(floorUtilization)} h-4 rounded-full transition-all duration-300 flex items-center justify-end pr-2`}
                            style={{ width: `${floorUtilization}%` }}
                          >
                            <span className="text-xs font-bold text-white">{floorUtilization.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Rack Space */}
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Layers className="h-5 w-5 text-purple-600" />
                            <h4 className="font-semibold text-gray-900">Rack Space (Pallet Positions)</h4>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium bg-${rackStatus.color}-100 text-${rackStatus.color}-800`}>
                            {rackStatus.icon} {rackStatus.status}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 mb-3">
                          <div>
                            <p className="text-xs text-gray-600">Total Positions</p>
                            <p className="text-lg font-bold text-gray-900">
                              {warehouse.totalRackSpace.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600">Occupied</p>
                            <p className="text-lg font-bold text-purple-600">
                              {warehouse.usedRackSpace.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600">Available</p>
                            <p className="text-lg font-bold text-green-600">
                              {(warehouse.totalRackSpace - warehouse.usedRackSpace).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="w-full bg-gray-200 rounded-full h-4">
                          <div
                            className={`${getUtilizationColor(rackUtilization)} h-4 rounded-full transition-all duration-300 flex items-center justify-end pr-2`}
                            style={{ width: `${rackUtilization}%` }}
                          >
                            <span className="text-xs font-bold text-white">{rackUtilization.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Space Efficiency Metrics */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                          <p className="text-sm text-blue-900 font-medium mb-1">Floor Space Efficiency</p>
                          <p className="text-2xl font-bold text-blue-700">
                            {(warehouse.currentStock / warehouse.usedFloorSpace).toFixed(2)}
                          </p>
                          <p className="text-xs text-blue-600">items per m²</p>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <p className="text-sm text-purple-900 font-medium mb-1">Rack Space Efficiency</p>
                          <p className="text-2xl font-bold text-purple-700">
                            {(warehouse.currentStock / warehouse.usedRackSpace).toFixed(2)}
                          </p>
                          <p className="text-xs text-purple-600">items per position</p>
                        </div>
                      </div>
                    </TabsContent>

                    {/* Storage Zones Tab */}
                    <TabsContent value="zones" className="space-y-4 mt-6">
                      {Object.entries(warehouse.storageZones).map(([zone, data]) => {
                        const zoneUtilization = (data.used / data.total) * 100;
                        return (
                          <div key={zone} className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                {zone === 'refrigerated' && <Thermometer className="h-5 w-5 text-blue-600" />}
                                {zone === 'ambient' && <Package className="h-5 w-5 text-green-600" />}
                                {zone === 'hazardous' && <span className="text-lg">⚠️</span>}
                                <h4 className="font-semibold text-gray-900 capitalize">{zone} Storage</h4>
                              </div>
                              <span className="text-sm font-medium text-gray-600">
                                {data.used.toLocaleString()} / {data.total.toLocaleString()} items
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div
                                className={`${getUtilizationColor(zoneUtilization)} h-3 rounded-full transition-all duration-300`}
                                style={{ width: `${zoneUtilization}%` }}
                              />
                            </div>
                            <p className="text-xs text-gray-600 mt-2">{zoneUtilization.toFixed(1)}% utilized</p>
                          </div>
                        );
                      })}
                    </TabsContent>

                    {/* Operations Tab */}
                    <TabsContent value="operations" className="space-y-4 mt-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Package className="h-5 w-5 text-orange-600" />
                            <h4 className="font-semibold text-gray-900">Picking Locations</h4>
                          </div>
                          <p className="text-3xl font-bold text-orange-600">{warehouse.pickingLocations}</p>
                          <p className="text-xs text-gray-600 mt-1">Active pick faces</p>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Truck className="h-5 w-5 text-green-600" />
                            <h4 className="font-semibold text-gray-900">Loading Bays</h4>
                          </div>
                          <p className="text-3xl font-bold text-green-600">
                            {warehouse.activeLoadingBays}/{warehouse.loadingBays}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">Currently active</p>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Package className="h-5 w-5 text-blue-600" />
                            <h4 className="font-semibold text-gray-900">Total Inventory</h4>
                          </div>
                          <p className="text-3xl font-bold text-blue-600">
                            {warehouse.currentStock.toLocaleString()}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">items in stock</p>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <Warehouse className="h-5 w-5 text-purple-600" />
                            <h4 className="font-semibold text-gray-900">Active Businesses</h4>
                          </div>
                          <p className="text-3xl font-bold text-purple-600">{warehouse.businesses.length}</p>
                          <p className="text-xs text-gray-600 mt-1">using this facility</p>
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>

                  {/* Alert Section */}
                  <div className="mt-6 pt-6 border-t">
                    {overallUtilization >= 90 ? (
                      <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                        <p className="text-sm text-red-900 font-medium">
                          🚨 <strong>Critical Capacity:</strong> Warehouse is at {overallUtilization.toFixed(1)}% capacity. 
                          Immediate action required - consider expanding or redistributing inventory.
                        </p>
                      </div>
                    ) : overallUtilization >= 70 ? (
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <p className="text-sm text-yellow-900 font-medium">
                          ⚡ <strong>High Utilization:</strong> Warehouse is at {overallUtilization.toFixed(1)}% capacity. 
                          Monitor space closely and plan for expansion if needed.
                        </p>
                      </div>
                    ) : (
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <p className="text-sm text-green-900 font-medium">
                          ✓ <strong>Optimal Capacity:</strong> Warehouse has sufficient capacity available 
                          ({(100 - overallUtilization).toFixed(1)}% free space).
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminWarehouses;