import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminLayout from '../components/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { mockWarehouses } from '../mock';
import { Warehouse } from 'lucide-react';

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

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse Management</h1>
          <p className="text-gray-600">Monitor warehouse capacity and inventory</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {warehouses.map((warehouse) => (
            <Card key={warehouse.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Warehouse className="h-6 w-6 text-orange-600" />
                  </div>
                  {warehouse.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Location</p>
                    <p className="font-medium">{warehouse.location}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Capacity</p>
                      <p className="font-medium">{warehouse.capacity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Current Stock</p>
                      <p className="font-medium">{warehouse.currentStock} items</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-600 mb-1">Businesses</p>
                    <p className="font-medium">{warehouse.businesses.length} businesses using this warehouse</p>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Utilization</span>
                      <span className="font-medium">
                        {((warehouse.currentStock / parseInt(warehouse.capacity)) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-orange-600 h-3 rounded-full transition-all duration-300"
                        style={{
                          width: `${(warehouse.currentStock / parseInt(warehouse.capacity)) * 100}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    {warehouse.currentStock / parseInt(warehouse.capacity) > 0.9 ? (
                      <div className="bg-red-50 p-3 rounded-lg">
                        <p className="text-sm text-red-900">
                          ⚠️ Warehouse is nearing capacity. Consider expanding or redistributing inventory.
                        </p>
                      </div>
                    ) : warehouse.currentStock / parseInt(warehouse.capacity) > 0.7 ? (
                      <div className="bg-yellow-50 p-3 rounded-lg">
                        <p className="text-sm text-yellow-900">
                          ⚡ Warehouse is 70%+ full. Monitor capacity closely.
                        </p>
                      </div>
                    ) : (
                      <div className="bg-green-50 p-3 rounded-lg">
                        <p className="text-sm text-green-900">
                          ✓ Warehouse has sufficient capacity available.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminWarehouses;