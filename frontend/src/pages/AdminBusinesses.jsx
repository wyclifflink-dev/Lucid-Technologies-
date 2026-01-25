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
import { toast } from '../hooks/use-toast';
import { mockBusinesses } from '../mock';
import { Check, X } from 'lucide-react';

const AdminBusinesses = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [businesses, setBusinesses] = useState(mockBusinesses);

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

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Business Management</h1>
          <p className="text-gray-600">Manage and approve business registrations</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Businesses</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Location</TableHead>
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
                    <TableCell>{business.location}</TableCell>
                    <TableCell className="capitalize">{business.shippingModel}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          business.status === 'approved'
                            ? 'bg-green-100 text-green-800 border-green-300'
                            : business.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800 border-yellow-300'
                            : 'bg-red-100 text-red-800 border-red-300'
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
                      {business.status === 'approved' && (
                        <span className="text-sm text-green-600">Active</span>
                      )}
                      {business.status === 'rejected' && (
                        <span className="text-sm text-red-600">Rejected</span>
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

export default AdminBusinesses;